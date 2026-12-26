"""
THE SMALL OBJECTS, SECOND PART (round 50): the pictures on the lit keys (the watch, the settings cabinet) and every mark of
the unit's state: what hurt it, how the wound stands, what ails it. One finished object each, with a shape of its own that
reads at 32 pixels. ./iconset.py brings them in; ./icons.py renders them.
"""
from iconset import *
from iconset import _S
IRON = E('iron', 0x33383c, 'steel', under=0xb8c0c4, rough=0.42, grime=1.0); SILV = E('silv', 0xb8c0c6, 'steel', under=0xf4fafc, rough=0.24); GUNM = E('gunm', 0x5c666c, 'steel', under=0xd0d8dc, rough=0.34, scratch=0.8); GOLD = E('gold', 0xc8902c, 'steel', under=0xffe8a0, grime_c=0x2c1804, rough=0.24)
WALN = E('waln', 0x6a3c1c, 'wood', under=0xb07c48); CRIM = E('crim', 0xa81418, 'glow', glow=0.10, rough=0.18, coat=1.0); WHITE = E('white', 0xd8d8cc, 'enamel', under=0xf4f4ec, chips=0.2, stain=0.2); RUBB = E('rubb', 0x1d2022, 'leather', under=0x5a6064, pebble=0.6)
def lens(p, w, n=14):
    """a leaf-shaped outline along a curve, w wide at its middle"""
    c = np.array([(q[0], q[1]) for q in catmull([(a, b, 0) for a, b in p], n)[0]]); d = np.gradient(c, axis=0); nn = np.stack([-d[:, 1], d[:, 0]], 1) / np.linalg.norm(d, axis=1)[:, None]; k = w * np.sin(np.linspace(0, math.pi, len(c)))[:, None] ** 0.7
    return [tuple(q) for q in c + nn * k] + [tuple(q) for q in (c - nn * k)[-2:0:-1]]
def rod(m, a, b, r, r2=None, segs=16):
    """a tapered bar from a to b"""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); o = lathe('r', [(0, 0), (r, 0), (r if r2 is None else r2, L), (0, L)], segs); d = (b - a) / L; ax = np.cross((0, 1, 0), d); s = np.linalg.norm(ax); c = d[1]
    if s > 1e-6: k = ax / s; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); R = np.eye(3) + s * K + (1 - c) * K @ K
    else: R = np.diag([1.0, 1.0 if c > 0 else -1.0, 1.0 if c > 0 else -1.0])
    X = np.eye(4); X[:3, :3] = R; X[:3, 3] = a; xform(o, X); shade(o, 0.6); give(o, m); return o
def grp(objs, m): return [rot([o], m)[0] for o in objs]

# ---------------------------------------------------------------------------------------------- the pictures on the keys
@icon
def gear():  # a machined wheel with five windows, its copper hub and bolts, and the brass pinion that drives it
    o = [sl(SILV, gearpts(20, 11, 5.2), -4.4, 4.4, 1.3, [(circ(12.6, 40), None)]), tor(GUNM, 13.6, 1.3, z=4.2, nu=44), sl(GUNM, circ(13.2, 40), -2.6, 1.6, 0.6, [(circ(2.9, 16, 8.6 * math.cos(a), 8.6 * math.sin(a)), None) for a in [math.pi / 2 + i * 2 * math.pi / 5 for i in range(5)]])]
    o += [tn(COPPER, [(0, 1), (5.6, 1), (5.6, 5.0), (4.8, 6.0), (0, 6.0)], 30), tn(SILV, [(0, 5.6), (3.2, 5.6), (2.8, 8.4), (0, 8.4)], 6)] + [tn(GOLD, [(0, 4), (1.3, 4), (1.1, 5.6), (0, 5.9)], 8, T(15.6 * math.cos(a), 15.6 * math.sin(a), 0)) for a in [0.29 + i * math.pi / 5.5 for i in range(11)][::2]]
    p = [sl(GOLD, gearpts(11.6, 8, 4.0), -4.6, 4.6, 1.2, [(circ(6.0, 26), 2.8)]), tn(GUNM, [(0, 2), (3.4, 2), (3.4, 6.0), (2.6, 6.8), (0, 6.8)], 20), tn(IRON, [(0, 6), (1.5, 6), (1.2, 7.8), (0, 7.8)], 6)]
    return o + grp(p, M(T(17.6, -18.4, 4.2), RZ(0.12)))
@icon
def map_():  # the projector itself: the slab, its lit field, the walls standing up out of it, and a pin
    o = [bx(IRON, 0, -3, 0, 46, 5, 38, 1.6), bx(GUNM, 0, -1.2, 0, 43, 4, 35, 1.0), bx(E('field', 0x0d4a5e, 'glow', glow=0.5), 0, 0.6, 0, 37, 1.6, 29, 0.2)] + [cy(GOLD, x, 0.8, z, 2.2, 2.4, b=0.4) for x in (-19.4, 19.4) for z in (-15.4, 15.4)]
    W = E('wallg', 0x7fe0f4, 'glow', glow=0.85); D = E('wallc', 0x3aa8c8, 'glow', glow=0.7)
    for x, z, w, d, h in ((-13, -11, 9, 1.8, 7), (-17.4, -5, 1.8, 14, 7), (-8.6, -5.6, 1.8, 8, 7), (4, -12.6, 17, 1.8, 7), (12, -6, 1.8, 13, 7), (-9, 5, 14, 1.8, 6), (-2, 9.6, 1.8, 9, 6), (15.6, 8, 5, 1.8, 6), (4.6, -2, 6, 1.8, 6)): o += [bx(D, x, 1.4 + h / 2, z, w, h, d, 0.2), bx(W, x, 1.4 + h, z, w + 0.4, 1.4, d + 0.4, 0.2)]
    return o + [rod(SILV, (6.4, 1.4, 6.4), (6.4, 19, 6.4), 1.0), bl(CRIM, 6.4, 21.5, 6.4, 6.0), tor(E('ringg', 0xffb040, 'glow', glow=0.8), 5.4, 0.8, 6.4, 2.0, 6.4, False)]
@icon
def clipboard():  # the task sheet: two things done, one to do, and the pencil
    o = [sl(WALN, chamfer(33, 43, 2.4, 0, -2), -2.8, 1.6, 1.1), sl(PAPER, rect(27, 34, 0, -4), 1.2, 2.6, 0.3), sl(GUNM, chamfer(20, 7, 1.8, 0, 16), 1, 6.0, 1.2), tor(GOLD, 4.2, 1.5, 0, 21, 2.4), tn(GOLD, [(0, 5.6), (1.5, 5.6), (1.2, 7), (0, 7.2)], 8, T(-6.6, 16, 0)), tn(GOLD, [(0, 5.6), (1.5, 5.6), (1.2, 7), (0, 7.2)], 8, T(6.6, 16, 0))]
    for i, y in enumerate((6.4, -4, -14.4)):
        o += [sl(INK, rect(12, 2.4, 5, y), 2.4, 3.0, 0), sl(INK, chamfer(8, 8, 0.6, -7.4, y), 2.4, 3.0, 0, [(rect(5.4, 5.4, -7.4, y), None)])]
        if i < 2: o.append(sl(E('tick', 0x2f9a3a, 'glow', glow=0.1), [(-11.4, y + 0.4), (-9.6, y + 2.4), (-7.8, y + 0.2), (-3.2, y + 6.4), (-1.6, y + 5), (-7.6, y - 3.6)], 2.8, 4.8, 0.5))
    p = [rod(YEL, (0, 0, 0), (0, 22, 0), 2.3, None, 6), rod(PAPER, (0, 0, 0), (0, -5, 0), 2.3, 0.7, 6), rod(INK, (0, -4, 0), (0, -6.6, 0), 1.0, 0.2, 6), rod(SILV, (0, 22, 0), (0, 25, 0), 2.5), rod(E('rub', 0xb8585a, 'leather', pebble=0), (0, 25, 0), (0, 28.6, 0), 2.3)]
    return o + grp(p, M(T(9, -16.4, 6.4), RZ(-0.52)))
@icon
def letter():  # an opened letter: the envelope, the sheet coming out of it, the wax
    AIR = E('air', 0xc4ae7e, 'paper', stain=0.6); o = [sl(AIR, chamfer(44, 28, 1), -3, -1.4, 0.3), sl(E('inner', 0x3c5a78, 'paper', stain=0.1), [(-21, 13), (21, 13), (1.6, 29), (-1.6, 29)], -3.2, -2.2, 0.3), sl(WHITE, chamfer(36, 34, 0.6, 0, 7), -1.2, 0.2, 0.2)] + [sl(INK, rect(w, 1.7, -14 + w / 2, y), 0.1, 0.7, 0) for w, y in ((14, 19.4), (27, 14.8), (24, 11.0))]
    o += [sl(AIR, [(-22, 13.6), (-22, -13.6), (2, -0.6)], 0.4, 1.6, 0.4), sl(AIR, [(22, 13.6), (22, -13.6), (-2, -0.6)], 0.4, 1.6, 0.4), sl(AIR, [(-21.6, -14), (21.6, -14), (1.6, 2.4), (-1.6, 2.4)], 1.4, 2.8, 0.6), tn(CRIM, [(0, 2.4), (7.0, 2.4), (7.6, 3.6), (6.6, 5.4), (4.6, 4.6), (0, 4.6)], 20, T(0, -1.4, 0)), sl(CRIM, star(5, 4.0, 1.8), 4.4, 6.0, 0.4, ())]
    xform(o[-1], T(0, -1.4, 0)); return rot(o, M(RZ(0.12), T(0, -6, 0)))
@icon
def coins():  # a small stack, one more leaning on it
    c = lambda y, x, z: [lt(GOLD, [(0, 0), (12.4, 0), (13.4, 0.9), (13.4, 4.1), (12.4, 5), (10.6, 5), (10.2, 4.2), (0, 4.2)], 40, T(x, y, z))]; o = []
    for i, (x, z) in enumerate(((0, 0), (1.2, -0.6), (-0.8, 0.6), (0.6, 0.2))): o += c(-20 + i * 5.4, x - 6, z - 4)
    d = [tn(GOLD, [(0, -2.6), (13.4, -2.6), (14.4, -1.7), (14.4, 1.7), (13.4, 2.6), (11.4, 2.6), (11, 1.6), (0, 1.6)], 40), sl(GOLD, [(-1.7, -8.6), (1.7, -8.6), (1.7, 8.6), (-1.7, 8.6)], 1.2, 3.2, 0.5), tb(GOLD, [(5, 4.4, 2.3), (2.2, 6.6, 2.3), (-3.6, 5.8, 2.3), (-4.2, 2.2, 2.3), (0, 0, 2.3), (4.2, -2.2, 2.3), (3.6, -5.8, 2.3), (-2.2, -6.6, 2.3), (-5, -4.4, 2.3)], 1.5, 46, 8)]
    return o + grp(d, M(T(8.6, -6.4, 11), RY(0.2), RX(-0.22), RZ(-0.2)))
@icon
def lattice():  # the skill tree: an old bonsai, a lamp grown on every branch
    rng = np.random.default_rng(5); o = [tb(WALN, [(0, -15, 0), (-3.4, -9, 1), (1.6, -3, 0), (-1, 3, 0), (-6, 8, 0)], 3.0, 30, 10), tb(WALN, [(0.6, -3, 0), (5, 1, 1), (10, 5.6, 1)], 2.1, 20, 8), tb(WALN, [(-1, 3, 0), (3, 9, -1), (3.4, 14, -1)], 1.9, 18, 8), tb(WALN, [(-2.6, -9.4, 1), (-9, -5, 2), (-13, -2.4, 2)], 1.6, 18, 8)] + [tb(WALN, [(0, -13, 0), (x * 0.6, -15.4, z * 0.6), (x, -17, z)], 1.5, 12, 7) for x, z in ((-7, 3), (6, 4), (1, 7))]
    for i, (x, y, z, r) in enumerate(((-8, 11, 0, 9.4), (12, 8.4, 1, 8.4), (3.4, 17.6, -1, 9.0), (-15, 0.4, 2, 6.4), (1, 9, -5, 8))):
        b = ellipsoid('lf', (0, 0, 0), (r, r * 0.66, r * 0.9), None, 20); g = get_co(b); n = get_nor(b); f = np.sin(g[:, 0] * 1.9 + i) * np.sin(g[:, 1] * 2.3 + 1) * np.sin(g[:, 2] * 2.0 + 2) + 0.5 * np.sin(g[:, 0] * 3.7 + 2 * g[:, 2]); set_co(b, g + n * (f * 1.15)[:, None]); shade(b, 0.4); give(b, E('leaf%d' % i, (0x3f7a2a, 0x4f8c30, 0x5c9a38, 0x376e28, 0x2c5a22)[i], 'flesh', stain_c=0x16300c, grime_c=0x0a1606, mottle=0.6, ao=6.0, coat=0.0, rough=0.7)); xform(b, T(x, y, z)); o.append(b)
    o += [bl(GLOWY, *p, 2.6) for p in ((-9, 7.6, 8.4), (12.6, 4.6, 8.4), (4.4, 15.6, 7.6), (-15.4, -2.6, 7.4), (-2.4, 14.4, 6.8))]
    return o + [lt(E('potb', 0x8a3c22, 'enamel', under=0xd08058), [(0, -26), (11, -26), (12, -24.6), (14.6, -18), (16.6, -17.6), (16.6, -14.8), (14, -14.8), (13.4, -16.6), (0, -16.6)], 8), tor(GOLD, 13.6, 0.8, 0, -20.4, 0, False)]
@icon
def speaker():  # a walnut cabinet, its big silver cone, a horn above
    o = [bx(WALN, 0, 0, -4, 32, 44, 22, 1.8), sl(RUBB, chamfer(27.4, 39.4, 1.6), 6.4, 8.2, 0.5), tn(GOLD, [(9.6, 8), (12.8, 8), (12.8, 9.6), (11.8, 10.4), (9.6, 9.6)], 36, T(0, -6.6, 0)), tn(GUNM, [(0, 4.6), (4, 5.0), (10.4, 8.8), (9.8, 9.4), (9.8, 8), (0, 3.6)], 36, T(0, -6.6, 0)), tn(COPPER, [(0, 4), (4.4, 4.6), (4.0, 6.8), (2.4, 8.2), (0, 8.6)], 24, T(0, -6.6, 0)), tn(GOLD, [(4.6, 8), (6.8, 8), (6.6, 9.8), (4.6, 9.4)], 28, T(0, 12.4, 0)), tn(COPPER, [(0, 7), (4.6, 8), (2.4, 9.2), (0, 10.2)], 24, T(0, 12.4, 0))]
    return o + [tn(GOLD, [(0, 8), (1.2, 8), (1, 9.2), (0, 9.4)], 8, T(x, y, 0)) for x in (-11.4, 11.4) for y in (-17.4, 17.4)] + [bx(IRON, x, -23.4, -4, 6, 3, 14, 0.6) for x in (-11, 11)] + [bx(GLOWR, 10.4, 6.6, 8.6, 2.2, 2.2, 1, 0.2)]
@icon
def crt():  # the monitor, a test picture burning on its tube
    o = [sl(GUNM, chamfer(44, 36, 3, 0, 1), -4, 8, 1.8, [(chamfer(30.6, 25.6, 3.4, -4.4, 2), 3.4)]), bx(IRON, 0, 0, -13, 34, 27, 20, 3.0), sl(RUBB, chamfer(32, 27, 3.6, -4.4, 2), 4.0, 8.8, 0.8, [(chamfer(27.4, 22.4, 3, -4.4, 2), None)])]
    C = (0xe8e4d0, 0xd8b428, 0x35b0c0, 0x3f9a3c, 0xa84498, 0xc0301c, 0x2c4ca8); w = 27.4 / 7
    o += [bx(E('bar%d' % i, c, 'glow', glow=0.62), -4.4 - 13.7 + (i + 0.5) * w, 4.6, 5.2 + 1.2 * (1 - ((i - 3) / 3.4) ** 2), w + 0.05, 17.4, 1.6, 0) for i, c in enumerate(C)] + [bx(E('barb%d' % i, c, 'glow', glow=0.5), -4.4 - 13.7 + (i + 0.5) * w, -6.8, 5.2 + 1.2 * (1 - ((i - 3) / 3.4) ** 2), w + 0.05, 5.4, 1.6, 0) for i, c in enumerate((0x2c4ca8, 0x101216, 0xa84498, 0x101216, 0x35b0c0, 0x101216, 0xe8e4d0))]
    return o + [tn(GOLD, [(0, 7.8), (3.4, 7.8), (3.0, 11.4), (0, 11.4)], 14, T(16.8, 10, 0)), tn(GOLD, [(0, 7.8), (3.4, 7.8), (3.0, 11.4), (0, 11.4)], 14, T(16.8, 1, 0)), tn(GLOWR, [(0, 7.8), (2.0, 7.8), (0, 10)], 12, T(16.8, -7.4, 0))] + [bx(IRON, x, -18.4, -2, 8, 5, 16, 0.8) for x in (-13, 13)]
@icon
def camera():  # a black reflex with a big coated lens and its flash
    o = [bx(RUBB, 0, -3, 0, 44, 22, 14, 2.0), bx(SILV, 0, 9.4, 0, 43, 5, 13, 1.4), bx(SILV, 0, -15, 0, 43, 3.4, 13, 1.0), sl(SILV, [(-8, 10), (8, 10), (5.6, 19), (-5.6, 19)], -5, 6, 1.4), bx(E('fl', 0xf4f0e0, 'glow', glow=0.6), 0, 14.4, 6.4, 8.4, 4.4, 1, 0.3), lt(IRON, [(0, 0), (4.6, 0), (4.6, 4), (0, 4)], 20, T(-15, 11.6, 0)), lt(CRIM, [(0, 0), (2.4, 0), (2.2, 3.4), (0, 3.6)], 14, T(15, 11.6, 0)), lt(SILV, [(0, 0), (3.4, 0), (3.4, 2), (0, 2)], 18, T(15, 11.2, 0))]
    o += [tn(SILV, [(0, 6), (13.4, 6), (13.4, 9), (12.4, 10), (0, 10)], 40, T(0, -3.4, 0)), tn(IRON, [(9.4, 9), (12, 9), (12, 17), (11, 18), (9.4, 17)], 40, T(0, -3.4, 0)), tn(GOLD, [(9.2, 16.6), (11.2, 16.6), (11.2, 18.2), (9.2, 18.2)], 40, T(0, -3.4, 0)), bl(E('coat', 0x24406c, 'glow', glow=0.2, coat=1.0, rough=0.05), 0, -3.4, 13, 9.4, 9.4, 4.0), bl(E('coat2', 0x9a5ab0, 'glow', glow=0.5), -2.6, -1, 16.2, 3.2, 3.2, 1.0), bl(E('coat3', 0xe8f8ff, 'glow', glow=0.9), -3.6, 0.4, 17.0, 1.5, 1.5, 0.6)]
    return o
@icon
def switches():  # one big switch thrown over, its lamp lit
    o = [sl(GUNM, chamfer(40, 44, 3), -4, 2.6, 1.5), sl(RUBB, chamfer(20, 28, 2, -5, -2), 2.2, 4.6, 0.8), tn(SILV, [(0, 4), (8.4, 4), (8.4, 6.6), (6.4, 8.4), (0, 8.4)], 6, T(-5, -2, 0))] + rot([lt(SILV, [(0, 0), (2.4, 0), (3.4, 12), (5.0, 20), (4.8, 22.6), (3, 24), (0, 24.4)], 20), lt(CRIM, [(3.6, 12.6), (5.4, 19.8), (5.3, 22.8), (3.2, 24.8), (0, 25.2)], 20)], M(T(-5, -2, 6), RX(math.pi / 2 - 0.95)))
    return o + [tn(GOLD, [(0, 2), (5.4, 2), (5.4, 4), (4.4, 4.8), (0, 4.8)], 24, T(13.4, 13, 0)), bl(E('okg', 0x46d060, 'glow', glow=0.9), 13.4, 13, 5, 3.8, 3.8, 3.4), tn(GOLD, [(0, 2), (5.4, 2), (5.4, 4), (4.4, 4.8), (0, 4.8)], 24, T(13.4, 0.6, 0)), bl(E('nor', 0x4a1410, 'glow', glow=0.05), 13.4, 0.6, 5, 3.8, 3.8, 3.4)] + [screw('s', x, y, 2.4, 2.0, GOLD, 0.6) for x in (-16, 16) for y in (-18.4, 18.4) if (x, y) != (16, 18.4)]
@icon
def reel():  # a film reel, its strip running off
    R = 19; o = [sl(SILV, circ(R, 48), 3.4, 5.6, 0.7, [(circ(5.0, 22, 11 * math.cos(a), 11 * math.sin(a)), None) for a in [0.3 + i * 2 * math.pi / 5 for i in range(5)]]), sl(GUNM, circ(R, 48), -5.6, -3.6, 0.5), tn(E('film', 0x2a1a14, 'leather', pebble=0, under=0x7a4a34, coat=0.6), [(0, -3.8), (15.6, -3.8), (15.6, 3.6), (0, 3.6)], 44), tn(GOLD, [(0, 5), (4.6, 5), (4.6, 7), (3.4, 8), (0, 8)], 6), tn(IRON, [(0, 7.6), (1.8, 7.6), (1.8, 9), (0, 9)], 12)]
    F = E('strip', 0x3a2218, 'leather', pebble=0, under=0x8a5a3c, coat=0.5); P = E('pic', 0xe0b060, 'glow', glow=0.4); pts = [(2, -15.4), (10, -17.4), (18, -21.4), (26, -20)]
    for i in range(len(pts) - 1):
        a, b = np.array(pts[i]), np.array(pts[i + 1]); c = (a + b) / 2; L = np.linalg.norm(b - a); t = math.atan2(b[1] - a[1], b[0] - a[0]); o += [bx(F, c[0], c[1], 0, L + 0.8, 1.2, 9.6, 0.2, RZ(t)), bx(P, c[0], c[1], 0, L * 0.6, 1.6, 5.4, 0.1, RZ(t))]
    return rot(o, RX(0.12))
@icon
def keycap():  # four of the board's keys, the one under the finger lit
    prof = [(0, -4), (8.6, -4), (8.8, -3), (6.9, 4.0), (6.2, 4.8), (0, 4.2)]; at = ((0, 0, -12.6), (-12.8, 0, 0), (0, 0, 0), (12.8, 0, 0)); L = ('W', 'A', 'S', 'D'); o = [bx(IRON, 0, -5.4, -3.4, 41, 4, 28, 1.4)]
    ST = {'W': [(-3, 3, -1.6, -3), (-1.6, -3, 0, 1), (0, 1, 1.6, -3), (1.6, -3, 3, 3)], 'A': [(-2.6, -3, 0, 3), (0, 3, 2.6, -3), (-1.6, -1, 1.6, -1)], 'S': [(2.4, 2.6, -2, 2.8), (-2, 2.8, -2.2, 0.4), (-2.2, 0.4, 2.2, -0.4), (2.2, -0.4, 2, -2.8), (2, -2.8, -2.4, -2.6)], 'D': [(-2, -3, -2, 3), (-2, 3, 1.4, 2), (1.4, 2, 2.4, 0), (2.4, 0, 1.4, -2), (1.4, -2, -2, -3)]}
    for (x, y, z), k in zip(at, L):
        m = E('kl', 0xe8a03c, 'glow', glow=0.35) if k == 'W' else BONE; o.append(lt(m, prof, 4, M(T(x, y, z), RY(math.pi / 4)))); o += [rod(INK, (x + a * 0.92, y + 4.7, z - b * 0.92), (x + c * 0.92, y + 4.7, z - d * 0.92), 0.62, None, 6) for a, b, c, d in ST[k]]
    return rot(o, RX(0.55))

# ---------------------------------------------------------------------------------------------- the readings
@icon
def food():  # a roast leg
    RO = E('roast', 0x8c3e12, 'flesh', stain_c=0x4a1c08, mottle=0.22, coat=0.5, rough=0.4, grime_c=0x2a0e04); o = lathe('m', [(0, 22), (6, 21.4), (11, 17), (12.6, 10), (11, 2), (6.6, -5), (3.6, -9), (0, -10)], 30); g = get_co(o); n = get_nor(o); set_co(o, g + n * (np.sin(g[:, 0] * 0.9) * np.sin(g[:, 1] * 0.7 + 1) * 0.7)[:, None]); shade(o); give(o, RO)
    return rot([o, lt(BONE, [(0, -21), (2.5, -20), (2.3, -14), (2.8, -7), (0, -7)], 14), bl(BONE, -2.4, -21.4, 0, 3.4, 3.2, 3), bl(BONE, 2.4, -21.4, 0, 3.4, 3.2, 3), bl(E('fatty', 0xe0a45c, 'flesh', coat=1.0, stain_c=0xa86028), -4.6, 13, 9.2, 2.6, 5, 1.6), tor(E('skinr', 0x7a3410, 'flesh'), 4.4, 1.2, 0, -7, 0, False)], RZ(-0.72))
@icon
def water():  # a big clear bottle, full
    W = E('wat', 0x2a86d0, 'glow', glow=0.22, rough=0.06, coat=1.0); L = E('watl', 0x9fe0ff, 'glow', glow=0.8)
    return [lt(W, [(0, -22), (10.6, -22), (12, -20.4), (12, -8), (11, -6), (12, -4), (12, 4), (10, 9), (5.6, 13), (5.0, 15), (0, 15)], 32), tor(W, 11.4, 1.0, 0, -13, 0, False), lt(E('neck', 0xa8d8ec, 'glass', alpha=0.9), [(0, 14.6), (5.2, 14.6), (5.2, 18), (0, 18)], 24), lt(WHITE, [(0, 17), (6.4, 17), (6.4, 22.6), (5.6, 23.6), (0, 23.6)], 14)] + [rod(L, (-6.6, -18, 9.6), (-6.6, 3, 9.8), 1.1, None, 8), bl(L, 4.2, -14, 11, 1.6), bl(L, 6, -8.4, 10, 1.1), bl(L, 3.4, 0.4, 11.2, 1.3)]
@icon
def sleep():  # the moon and two stars
    M_ = E('moonp', 0xe0c878, 'glow', glow=0.28, mottle=0.35, stain=0.4, stain_c=0x9a7a38); S_ = E('starp', 0xfff0b0, 'glow', glow=0.75); o = rot([sl(M_, circ(21, 48), -4.6, 4.6, 2.6, [(circ(17.6, 44, 10.6, 5.4), None)])], RZ(0.1))
    return o + grp([sl(S_, star(5, 6.4, 2.8), -1.8, 1.8, 0.6)], T(9.6, 7.6, 2)) + grp([sl(S_, star(5, 4.0, 1.8), -1.4, 1.4, 0.4)], T(15.6, -5.4, 2))

# ---------------------------------------------------------------------------------------------- what hurt it
@icon
def claw():  # three cuts, side by side
    o = []
    for i, x in enumerate((-13, 0, 13)):
        d = (0, 4, 0)[i]; c = [(x + 7, 18 + d), (x + 2.4, 5 + d), (x - 5, -19 + d)]; o += [sl(MEAT, lens(c, 4.6), -2, 1.4, 1.0), sl(CRIM, lens([(a * 1.0, b * 0.92) for a, b in c], 2.9), 1.0, 3.2, 0.9)]
    return o + [bl(CRIM, -18, -23.4, 1, 2.0, 2.8, 1.6), bl(CRIM, 8.6, -22.6, 1, 1.7, 2.4, 1.4)]
@icon
def razor():  # a blade, wet along one edge
    H = [(chamfer(7, 5.4, 1.6, -11.4, 0), None), (chamfer(7, 5.4, 1.6, 11.4, 0), None), (rect(17, 2.2), None), (circ(2.9, 16), None)]; pts = [(-20, -12.6), (20, -12.6), (20, -6), (17.6, -4), (17.6, 4), (20, 6), (20, 12.6), (-20, 12.6), (-20, 6), (-17.6, 4), (-17.6, -4), (-20, -6)]
    return rot([sl(SILV, pts, -1.0, 1.0, 0.5, H[:3]), sl(E('edge', 0xf0f8fa, 'steel', under=0xffffff, grime=0.1), rect(40, 2.6, 0, 12.2), -0.7, 1.3, 0.5), sl(CRIM, [(-20.4, -13.4), (20.4, -13.4), (20.4, -9), (13, -6.4), (8, -9.4), (0, -5), (-7, -9.4), (-14, -7.4), (-20.4, -9.6)], -1.5, 1.7, 0.7), bl(CRIM, 6.4, -17.4, 0.4, 2.4, 3.8, 2)], RZ(0.42))
@icon
def dagger():  # a knife with blood to half its blade
    o = [sl(SILV, [(-4.6, 4), (-4.6, -14), (0, -25), (4.6, -14), (4.6, 4)], -1.8, 1.8, 1.4), sl(GUNM, [(-1.0, 3), (-1.0, -13), (1.0, -13), (1.0, 3)], 1.4, 2.3, 0.2), sl(CRIM, [(-5.2, -9), (-5.2, -14.4), (0, -26.4), (5.2, -14.4), (5.2, -7), (2.6, -9.6), (0, -5.4), (-2.6, -10.6)], -2.3, 2.5, 1.2), bx(GOLD, 0, 5.4, 0, 19, 4, 7, 1.4), lt(LEATH, [(0, 7), (3.4, 7), (3.9, 12), (3.4, 19), (0, 19)], 16)] + [tor(IRON, 3.7, 0.75, 0, y, 0, False, 20) for y in (9, 11.8, 14.6, 17.4)] + [lt(GOLD, [(0, 18.6), (4.6, 18.6), (4.8, 21), (3, 23.4), (0, 23.8)], 18), bl(CRIM, 7.4, -23, 0, 2.0, 3.0, 1.8)]
    return rot(o, RZ(-0.62))
@icon
def bruise():  # the blot: black at the heart, purple, then yellow
    r = np.random.default_rng(3); blot = lambda R, z0, z1, m, s: sl(m, [((R * (1 + 0.10 * math.sin(3 * a + s) + 0.05 * math.sin(7 * a + 2 * s))) * math.cos(a), (R * 0.9 * (1 + 0.10 * math.sin(3 * a + s) + 0.05 * math.sin(7 * a + 2 * s))) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 41)[:-1]], z0, z1, m and 1.4)
    return [blot(20, -2.6, 1.0, E('brz0', 0x9a8a34, 'flesh', stain_c=0x5a5a1c, mottle=0.5), 0.4), blot(15.6, 0.4, 2.8, E('brz1', 0x8a3a94, 'flesh', stain_c=0x4a1a5c, mottle=0.5), 1.0), blot(10.4, 2.2, 4.6, E('brz2', 0x4a1c70, 'flesh', stain_c=0x240c40, mottle=0.4), 1.8), blot(5.0, 4.0, 6.0, E('brz3', 0x1c0a30, 'flesh', stain_c=0x0a0414), 2.4)]
@icon
def teeth():  # jaws, wide open
    G_ = E('gumj', 0x8c1c24, 'flesh'); F_ = E('fang', 0xe4d8b0, 'bone', grime=0.6, stain=0.3); o = [xform2(tor(G_, 16.4, 4.4, nu=48), S3(1.12, 1.0, 1.0)), sl(E('maw', 0x240408, 'flesh'), [(x * 1.12, y) for x, y in circ(15, 36)], -4.6, -3, 0)]
    for i in range(16):
        a = (i + 0.5) / 16 * 2 * math.pi; big = i % 8 in (2, 5); side = abs(math.cos(a)) > 0.86; L = 12.4 if big else 6 if side else 9; x, y = 15.4 * 1.12 * math.cos(a), 15.4 * math.sin(a); d = np.array([-x * 0.55, -y, 0.0]); d /= np.linalg.norm(d); o.append(rod(F_, (x, y, 2.4), tuple(np.array([x, y, 4.4]) + d * L), 2.9 if big else 2.4, 0.25, 9))
    return o
def S3(a, b, c): return np.diag([a, b, c, 1.0])
def xform2(o, m): xform(o, m); return o
@icon
def fire():  # one flame, red round orange round yellow
    f = lambda k, dx, dy: [(x * k + dx, y * k + dy) for x, y in catm([(0, -22), (10.6, -19), (15, -10), (13, 0), (9.6, 5), (10.6, 11), (6.6, 7.4), (4.4, 15), (-1.4, 24), (-1.6, 14), (-7, 7), (-10, 11.4), (-10.8, 5), (-14.6, -3), (-14.6, -12), (-9.4, -19.6)])]
    return [sl(E('fl1', 0xc42408, 'glow', glow=0.45), f(1, 0, 0), -3, 3, 2.4), sl(E('fl2', 0xf07010, 'glow', glow=0.7), f(0.70, 0.4, -5.6), 1.6, 5.2, 1.6), sl(E('fl3', 0xffd040, 'glow', glow=0.95), f(0.40, 0.6, -11), 4.4, 7, 1.0)]
def catm(p, n=60): return [(q[0], q[1]) for q in catmull([(a, b, 0) for a, b in p] + [(p[0][0], p[0][1], 0)], n)[0]][:-1]
@icon
def fracture():  # a bone snapped in two
    h = lambda s: [lt(BONE, [(0, 1), (3.7, 1.6), (3.2, 5), (3.4, 12), (4.8, 17), (0, 17)], 18), bl(BONE, -3.9, 19, 0, 5.2, 4.8, 4.8), bl(BONE, 3.9, 19, 0, 5.2, 4.8, 4.8)] + [rod(BONE, (2.6 * math.cos(a), 1.6, 2.6 * math.sin(a)), (2.9 * math.cos(a), -3.4 - 1.6 * (i % 2), 2.9 * math.sin(a)), 1.5, 0.2, 6) for i, a in enumerate(np.linspace(0, 2 * math.pi, 7)[:-1])] + [lt(CRIM, [(0, -1), (2.6, 0.4), (2.6, 1.9), (0, 2.2)], 14)]
    return rot(grp(h(1), M(T(4.4, 5.6, 0), RZ(-0.24))) + grp(h(-1), M(T(-2.6, -5.0, 0), RZ(math.pi + 0.2))), RZ(-0.72)) + [grp([sl(CRIM, [(0, 0), (1.5, 6), (0, 11.4), (-1.5, 6)], -1, 1, 0.5)], M(RZ(a), T(0, 8.4, 0)))[0] for a in (0.95, 0.42, -2.1, -2.7)]
@icon
def shard():  # a splinter of glass, sharp end down in blood
    A = E('gl1', 0x6ab8cc, 'glow', glow=0.18, rough=0.04, coat=1.0); B = E('gl2', 0xc8f4ff, 'glow', glow=0.6); C = E('gl3', 0x2a6a80, 'glow', glow=0.1, rough=0.05, coat=1.0)
    return rot([sl(A, [(0, -24), (8.6, -6), (10, 9), (2.4, 24), (-7.6, 13), (-10, -3)], -2.4, 2.2, 1.0), sl(B, [(1.6, 21), (-5.6, 12.6), (-7.4, 0), (-3.6, 2), (-1.4, 11)], 1.8, 3.0, 0.5), sl(C, [(1.2, -10), (7.4, -4), (8.4, 8), (3.4, 16), (1.6, 4)], 1.8, 2.8, 0.4), sl(CRIM, [(0, -25.6), (7.8, -9), (4.6, -7), (2.4, -11), (0, -5.4), (-3.4, -10), (-6.4, -8.4)], -3, 3.4, 1.0)], RZ(-0.5)) + [sl(A, [(13, -10), (18, -4), (14.6, 1.4), (11.6, -4)], -1.2, 1.2, 0.5)]
@icon
def saw():  # a bone saw
    t = [(-24 + i * 3.0 + (1.5 if k else 0), -8.4 if k else -4.6) for i in range(12) for k in (0, 1)]; o = [sl(SILV, t + [(12, -4.6), (12, 6), (-20, 5), (-24, 1)], -0.9, 0.9, 0.3), bx(GOLD, -5, 6.4, 0, 34, 3.6, 3.4, 0.8), sl(CRIM, [(x, y - 0.5) for x, y in t[:15]] + [(-3, -2), (-8, -4), (-13, -1.4), (-19, -4), (-24.4, -1.6)], -1.4, 1.5, 0.4)]
    return rot(o + [sl(WALN, [(11, 9), (17, 10), (24, 7), (27, 0), (24.6, -9), (18, -14), (14.6, -11), (17, -7), (12, -6)], -3.4, 3.4, 1.8, [(chamfer(6.4, 9, 2, 20, -1), None)]), tn(GOLD, [(0, 3), (1.6, 3), (1.4, 4.4), (0, 4.6)], 10, T(14.4, 5, 0))], RZ(0.52))

# ---------------------------------------------------------------------------------------------- how the wound stands
@icon
def splint():  # two boards, the straps round them
    P = E('board', 0xa87840, 'wood', under=0xd8b078); o = [bx(P, x, 0, 0, 6.6, 46, 5, 1.2) for x in (-8, 8)] + [lt(BONE, [(0, -19), (3.4, -18), (2.8, -8), (2.8, 8), (3.4, 18), (0, 19)], 14)] + [bx(WHITE, 0, y, 0, 26, 6.6, 8.6, 1.6) for y in (-12, 0, 12)] + [bx(CRIM, 0, 0, 4.4, 2.2, 5.4, 1, 0.2), bx(CRIM, 0, 0, 4.4, 5.4, 2.2, 1, 0.2)]
    return rot(o, RZ(-0.7))
@icon
def stitch():  # the curved needle, its thread through three stitches
    a = np.linspace(-2.5, 1.0, 40); n = sweep('nd', None, lambda t: [((0.35 + 1.9 * min(1.0, t * 2.6)) * math.cos(q), (0.35 + 1.9 * min(1.0, t * 2.6)) * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 11)[:-1]], path=[np.array([-2 + 14 * math.cos(q), 5 + 14 * math.sin(q), 2.0]) for q in a], up=(0, 0, 1), caps=True); shade(n); N_ = [give(n, SILV)]
    TH = E('thr', 0x1f5fae, 'cloth', under=0x6aa8e8, weave=None); return N_ + [tb(TH, [(5.4, 17, 2), (13, 19, 2), (17, 10, 2), (12, 2, 2), (18, -6, 2), (12, -13, 2), (2, -15, 2), (-12, -17, 2), (-20, -14, 2)], 1.35, 90, 8)] + [bx(TH, x, -16 + 0.1 * x, 2.4, 2.2, 9, 2.2, 0.6, RZ(0.16)) for x in (-12, -4, 4)]
@icon
def bandage():  # a roll, its loose end marked with the cross
    C_ = E('gauze', 0xd8cfb8, 'cloth', under=0xfaf6ea, weave=(1.5, 0.5), grime=0.5); r = lambda t: 2.4 + t * 1.86; pts = [(r(t) * math.cos(t * 2 * math.pi), r(t) * math.sin(t * 2 * math.pi)) for t in np.linspace(0, 6.0, 150)]; n = len(pts); out = [(x * (1 + 1.25 / max(1, math.hypot(x, y))), y * (1 + 1.25 / max(1, math.hypot(x, y)))) for x, y in pts]
    o = [grp([lt(C_, [(0, -9), (13.8, -9), (14.6, -8), (14.6, 8), (13.8, 9), (0, 9)], 40)], RX(math.pi / 2))[0]] + [tor(E('gzl', 0x9a8c70, 'cloth', weave=None), R, 0.42, z=9.0, nu=40) for R in (4, 6.5, 9, 11.5)] + [tn(E('gzc', 0x3a3024, 'cloth', weave=None), [(0, 8.6), (2.4, 8.6), (2.4, 9.4), (0, 9.4)], 16)]
    o += [bx(C_, 13, -13.8, 0, 24, 1.8, 18, 0.5, RZ(-0.04)), bx(CRIM, 17.4, -12.7, 0, 9.4, 1.0, 3.2, 0.1, RZ(-0.04)), bx(CRIM, 17.4, -12.7, 0, 3.2, 1.0, 9.4, 0.1, RZ(-0.04))]; return rot(o, M(RX(0.24)))

# ---------------------------------------------------------------------------------------------- what ails it
@icon
def thermo():  # a glass thermometer, right up in the red
    o = [lt(E('tg', 0xc4dce0, 'glass', alpha=0.95), [(0, -14), (4.6, -14), (4.6, 20), (3.4, 23.6), (0, 24.6)], 22), bl(CRIM, 0, -17.4, 0, 7.4), rod(E('merc', 0xe02814, 'glow', glow=0.6), (0, -14, 4.3), (0, 15, 4.3), 1.7), tor(GOLD, 5.0, 1.1, 0, -10.6, 0, False), bl(E('hl', 0xffc8b8, 'glow', glow=0.9), -2.8, -15, 6.2, 1.7)] + [bx(INK, 3.0, y, 4.0, 3.0, 1.0, 1.2, 0) for y in (-5, 0, 5, 10, 15)]
    return rot(o, RZ(-0.5))
@icon
def gauge():  # pressure, over the red line
    o = [tn(GOLD, [(0, -5), (19, -5), (20.6, -3), (20.6, 3), (19, 5), (17, 5), (17, 2.6), (0, 2.6)], 44), tn(WHITE, [(0, 2.4), (17, 2.4), (17, 3), (0, 3)], 44), bx(GUNM, 0, -22, -1, 8, 7, 7, 1.0)] + [grp([bx(INK if a > -0.4 else CRIM, 0, 13.4, 3.2, 1.6 if i % 2 else 2.4, 4.4, 0.8, 0)], RZ(a))[0] for i, a in enumerate(np.linspace(2.1, -2.1, 11))]
    o += [sl(E('redz', 0xc42018, 'glow', glow=0.2), [(16 * math.cos(a), 16 * math.sin(a)) for a in np.linspace(-0.56, 0.95, 14)] + [(9.4 * math.cos(a), 9.4 * math.sin(a)) for a in np.linspace(0.95, -0.56, 14)], 2.9, 3.4, 0)]
    return o + grp([sl(INK, [(-1.9, -5), (1.9, -5), (0.5, 14.6), (-0.5, 14.6)], 3.6, 5.0, 0.3)], RZ(-1.45)) + [tn(GOLD, [(0, 3), (3.4, 3), (3, 6), (0, 6.4)], 16)]
@icon
def wilt():  # a flower that has given up
    ST_ = E('stem', 0x4a6a2a, 'flesh', stain_c=0x2a3a14, coat=0.2); PE = E('petal', 0xa03058, 'flesh', stain_c=0x501028, coat=0.3); o = [tb(ST_, [(-9, -22, 0), (-10, -8, 0), (-8, 6, 0), (-2, 15, 0), (6, 14, 0), (9.4, 7, 0)], 1.8, 50, 8), sl(ST_, lens([(-10, -10), (-16, -8), (-21, -14)], 3.0), -0.8, 0.8, 0.4), sl(ST_, lens([(-9.4, -2), (-3, -3), (1, -9)], 2.8), -0.8, 0.8, 0.4), bl(ST_, 9.8, 5.4, 0, 3.6, 3, 3.6)]
    for i in range(6): a = i * math.pi / 3; b = bl(PE, 0, 0, 0, 4.2, 7.4, 1.9); xform(b, M(T(10, 0.4, 0), RY(a), RX(0.42), T(0, -4.4, 3.4))); o.append(b)
    return o + [bl(GLOWY, 10, -2.6, 0, 2.8), grp([bl(PE, 0, 0, 0, 5.4, 2.2, 1.4)], M(T(4, -21, 3), RZ(0.3)))[0], grp([bl(PE, 0, 0, 0, 4.4, 1.9, 1.4)], M(T(15.6, -20.4, 0), RZ(-0.4)))[0]]
@icon
def hourglass():
    W_ = WALN; G_ = E('hgl', 0xb8d8dc, 'glass', alpha=0.55); SA = E('sand', 0xd8a040, 'glow', glow=0.25, mottle=0.4)
    return [lt(W_, [(0, y), (14, y), (15, y + 1.4), (15, y + 3.6), (14, y + 5), (0, y + 5)], 24) for y in (-24, 19)] + [lt(G_, [(0, -19), (11, -19), (11.6, -12), (8, -5), (1.6, 0), (8, 5), (11.6, 12), (11, 19), (0, 19)], 28), lt(SA, [(0, -18.8), (10.4, -18.8), (10.6, -14), (4, -9.4), (0, -7.4)], 24), lt(SA, [(0, 0.4), (1.5, 1), (7, 6), (9.0, 9.6), (0, 8.6)], 24), rod(SA, (0, -8, 0), (0, 1, 0), 0.7)] + [rod(GOLD, (13 * math.cos(a), -19, 13 * math.sin(a)), (13 * math.cos(a), 19, 13 * math.sin(a)), 1.4, None, 10) for a in (0.5, 2.6, 4.7)]
@icon
def sun():  # heat
    A = E('sun1', 0xf09018, 'glow', glow=0.6); B = E('sun2', 0xffd450, 'glow', glow=0.9); return [bl(B, 0, 0, 0, 10.4, 10.4, 7), tor(A, 10.4, 1.9)] + [grp([sl(A if i % 2 else E('sun3', 0xd0500c, 'glow', glow=0.45), [(-3.6, 13.4), (3.6, 13.4), (0.4, 23.6 if i % 2 == 0 else 20), (-0.4, 23.6 if i % 2 == 0 else 20)], -2, 2, 1.0)], RZ(i * math.pi / 5))[0] for i in range(10)]
@icon
def cold():  # a crystal of ice
    A = E('ice1', 0x6cc4ea, 'glow', glow=0.35, rough=0.08, coat=1.0); B = E('ice2', 0xd4f6ff, 'glow', glow=0.85); o = []
    for i in range(6): o += grp([sl(A, [(-2.4, 2), (2.4, 2), (2.4, 19), (0, 23.6), (-2.4, 19)], -2.4, 2.4, 1.0), sl(B, [(-0.7, 3), (0.7, 3), (0.7, 18), (-0.7, 18)], 2.0, 2.9, 0.1)] + [grp([sl(A, [(-1.8, 0), (1.8, 0), (1.8, 7), (0, 10), (-1.8, 7)], -1.9, 1.9, 0.8)], M(T(0, y, 0), RZ(s * 0.95)))[0] for y in (9.4,) for s in (-1, 1)], RZ(i * math.pi / 3))
    return o + [sl(B, circ(4.8, 6), -3, 3.6, 1.0)]
@icon
def cloud():  # rained on
    C_ = E('cl', 0x7c8a9a, 'cloth', weave=None, under=0xb8c4d0, mottle=0.4); b = fuse([ellipsoid('c%d' % i, p[:3], (p[3], p[3] * 0.86, p[3] * 0.8), None, 14) for i, p in enumerate(((-12, 5, 0, 8.4), (-3, 11, 0, 10.4), (9, 8.4, 0, 9.4), (15, 3.4, 0, 6.6), (0, 3, 0, 9)))], 'cld', 0.9, 6000); shade(b); give(b, C_)
    D_ = E('rain', 0x2f90e0, 'glow', glow=0.4, coat=1.0); return [b] + [lt(D_, [(0, -6), (2.7, -4.6), (3.4, -2), (1.8, 2.4), (0, 6.4)], 14, T(x, y, 2)) for x, y in ((-11, -11.4), (1, -17), (12, -11))]
@icon
def ale():  # a full mug
    A_ = E('beer', 0xc87814, 'glow', glow=0.3, coat=1.0, rough=0.08); F_ = E('foam', 0xf0e8d0, 'cloth', weave=None, under=0xffffff, grime=0.4); o = [lt(A_, [(0, -20), (11.4, -20), (12.4, -18), (12.4, 8), (0, 8)], 12), tor(GOLD, 12.6, 1.4, 0, -17.4, 0, False), tor(GOLD, 12.6, 1.4, 0, 5, 0, False), tb(E('mgh', 0xd8b070, 'glow', glow=0.15, coat=1.0), [(11, 4, 0), (21, 3, 0), (22, -8, 0), (12, -13, 0)], 2.3, 30, 10)]
    return rot(o + [bl(F_, x, y, z, r, r * 0.8, r) for x, y, z, r in ((-7, 10, 3, 6), (1, 12, 4, 7), (8, 10, 2, 5.6), (0, 11, -5, 7), (-10, 4, 7.4, 3.0), (-9.4, 0, 8.4, 2.0))] + [rod(E('shine', 0xffe0a0, 'glow', glow=0.9), (-5, -15, 11.4), (-5, 1, 11.4), 1.0)], T(-3, 0, 0))
@icon
def crystal():  # what is taking hold of it
    o = []
    for i, (x, z, h, t, a) in enumerate(((0, 0, 27, 0.0, 0), (-8, 2, 19, 0.42, 1), (8.4, 2, 21, -0.36, 2), (-3.6, 7, 12, 0.24, 3), (6, 7.4, 11, -0.3, 4), (-14, -1, 11, 0.8, 5), (14.4, -1, 12, -0.72, 6))): m = E('cry%d' % i, (0x7a28b0, 0x54208c, 0x9a34c0, 0xc850e0, 0x7028a8, 0x401870, 0x5a2090)[i], 'glow', glow=(0.35, 0.2, 0.4, 0.7, 0.4, 0.15, 0.25)[i], coat=1.0, rough=0.08); o.append(lt(m, [(0, 0), (4.6 * h / 24 + 1.4, 0), (5.2 * h / 24 + 1.6, h * 0.7), (0, h)], 6, M(T(x, -15, z), RZ(t), RY(a))))
    return o + [bl(E('blk', 0x16101c, 'flesh', coat=1.0), 0, -17, 1, 18.4, 5.4, 11), bl(E('blk', 0x16101c, 'flesh', coat=1.0), 11, -18, 5, 8, 4, 6)]
@icon
def weight():  # too much to carry
    return [lt(IRON, [(0, -21), (12, -21), (14, -19), (17, -10), (16, -1), (10, 5), (5, 7), (0, 7)], 32), tor(IRON, 9.4, 2.9, 0, 12.4, 0)] + grp([tn(CRIM, [(0, 0), (8.6, 0), (8.2, 2.6), (0, 3.2)], 30)], T(0, -9.4, 14.6)) + grp([sl(WHITE, rect(2.0, 7.4, -4.4, 0), 2.6, 4, 0.2)] + [sl(WHITE, chamfer(4.6, 7.4, 1.2, x, 0), 2.6, 4, 0.2, [(rect(1.5, 4.0, x, 0), None)]) for x in (0, 5)], T(-0.4, -9.4, 14.6))
