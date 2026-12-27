"""
THE SMALL OBJECTS, FOURTH PART: the programs of the wrist unit's old office computer, and what was gilt or belonged to no one.
Made to be drawn (./stylepass.py): few parts, each big enough to be seen at sixteen pixels, plain strong colours, no grain.
"""
from iconset3 import *
PC = R_('pc', 0xcfc6a6, wear=0.0, grime=0.2); PCD = R_('pcd', 0x9c947a, wear=0.0, grime=0.2); SCR = R_('scr', 0x0e3222, 'bake', wear=0.0); GRN = R_('grn4', 0x46e07a, 'bake', wear=0.0); REDK = R_('redk', 0xcc2a22, 'bake', wear=0.0); YELK = R_('yelk', 0xe8b020, 'bake', wear=0.0); BLUK = R_('bluk', 0x2a68c0, 'bake', wear=0.0); GRNK = R_('grnk', 0x2c8a50, 'bake', wear=0.0)
CREAM = R_('cream', 0xece2c2, 'paper', wear=0.0, grime=0.1); NAVY = R_('navy', 0x24407c, 'paper', wear=0.0, grime=0.0); REDI = R_('redi', 0xc4281c, 'paper', wear=0.0, grime=0.0); YPAD = R_('ypad', 0xf0d860, 'paper', wear=0.0, grime=0.1); CLNS = R_('clns', 0xb8bcb8, 'metal', wear=0.0, metal=0.2); BLK4 = R_('blk4', 0x24262a, 'bake', wear=0.0); WOODP = R_('woodp', 0xe08a28, 'wood', wear=0.0); BLUEP = R_('bluep', 0x2858b0, 'paper', wear=0.0, grime=0.0); LINEW = R_('linew', 0xd8ecff, 'paper', wear=0.0, grime=0.0); GLSB = R_('glsb', 0x9cdcec, 'bake', wear=0.0)
NEW = set()
def new(f): I[f.__name__.rstrip('_')] = f; NEW.add(f.__name__.rstrip('_')); return f
def stroke(m, pts, w, z0, z1):
    """a drawn line: a bar for each of its lengths"""
    o = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]): l = math.hypot(x1 - x0, y1 - y0); o += rot([sl(m, rect(l + w * 0.8, w), z0, z1)], M(T((x0 + x1) / 2, (y0 + y1) / 2, 0), RZ(math.atan2(y1 - y0, x1 - x0))))
    return o
def screwdriver(m): return [lt(m, [(0, 0), (3.6, 0), (5.0, 1.6), (5.0, 13), (4.0, 15), (0, 15)], 10), lt(CLNS, [(0, -21), (2.5, -21), (2.5, 1), (0, 1)], 14), sl(CLNS, [(-2.5, -20), (2.5, -20), (4.0, -25), (3.4, -28), (-3.4, -28), (-4.0, -25)], -1.6, 1.6, 0.2)]

@new
def pstatus():  # the Institute's own beige machine, a pulse on its tube and the heart it belongs to
    o = [bx(PC, 0, -17, -2, 44, 10, 32, 1.2), bx(PCD, 0, -10.6, -4, 20, 4, 18, 0.6), bx(PC, 0, 8, -8, 34, 27, 22, 2.4), sl(PC, chamfer(42, 33, 2.4, 0, 8), 0, 9, 1.2, [(chamfer(33, 24, 2.0, 0, 9), None)]), sl(SCR, chamfer(34, 25, 1.4, 0, 9), 4, 6)]
    o += stroke(GRN, [(-15.4, 7), (-8.6, 7), (-5.6, 16), (-1.2, 0.6), (1.6, 7), (4.4, 7)], 2.2, 6, 7) + [bl(REDK, 8.4, 13.2, 6.6, 3.3, 3.3, 1.6), bl(REDK, 13.0, 13.2, 6.6, 3.3, 3.3, 1.6), sl(REDK, [(5.4, 12.2), (16.0, 12.2), (10.7, 4.6)], 6, 7.8, 0.3)]
    return o + [bx(BLK4, 11, -16, 14.2, 15, 2.6, 1, 0.1), bx(PCD, -12, -16, 14.2, 11, 1.4, 1, 0.1), bx(GRNK, -18.6, -19, 14.4, 2.4, 2.4, 1, 0.1)]
@new
def pmap():  # a floor plan folded in three, the way walked marked in red, the place pinned
    o = []; w = 15.0; st = [[[(-7, 14), (-1, 14), (-1, 6), (7, 6)], [(-7, -4), (2, -4), (2, -16)]], [[(-7, 6), (3, 6), (3, 15)], [(-7, -10), (-1, -10), (-1, -2), (7, -2)]], [[(-7, -2), (0, -2), (0, -16)], [(-5, 15), (-5, 7), (7, 7)]]]
    rt = [[(-4, -12), (-4, -9.4), (7, 0)], [(-7, 0.6), (-1, 1.8), (7, -8)], [(-7, -8), (-3, -9), (4, 0)]]
    for k in range(3):
        a = 0.55 if k % 2 == 0 else -0.55; x = (k - 1) * w * 2 * math.cos(0.55) * 0.5 * 1.0; p = [sl(CREAM if k != 1 else R_('cream2', 0xdacfa8, 'paper', wear=0.0, grime=0.1), rect(w, 38), -0.6, 0.6)]
        for q in st[k]: p += stroke(NAVY, q, 1.9, 0.6, 1.0)
        p += stroke(REDI, rt[k], 1.7, 0.7, 1.3); o += rot(p, M(T(x, 0, 0), RY(a)))
    return o + rot([bl(REDK, 0, 13, 0, 4.4), lt(CLNS, [(0, 0), (1.3, 5), (1.3, 10), (0, 10)], 10)], M(T(12.4, 0, 3), RZ(-0.25)))
@new
def ptasks():  # a steno pad on its spiral, two things ticked and one not, the pencil that did it
    o = [bx(BLK4, 0, -1, -2.4, 34, 42, 2.4, 0.5), bx(YPAD, 0, -1, 0.4, 32.6, 40.6, 3.2, 0.4), bx(REDI, 0, 13.6, 2.2, 32.6, 1.3, 0.5, 0)]
    for i, y in enumerate((8, -2.6, -13.2)):
        o += [sl(CREAM, rect(7, 7, -10, y), 2.0, 2.4)] + [sl(NAVY, rect(7.4, 7.4, -10, y), 1.9, 2.2)] + [bx(NAVY, 5.2, y + 1.5, 2.2, 15 if i % 2 == 0 else 13, 1.8, 0.6, 0), bx(NAVY, 3.2, y - 2.1, 2.2, 11, 1.8, 0.6, 0)] + (stroke(REDI, [(-13.6, y + 0.6), (-10.6, y - 3.0), (-5.4, y + 5.4)], 2.3, 2.4, 3.2) if i < 2 else [])
    o += [rot([tor(CLNS, 3.2, 0.95)], M(T(x, 20, 0), RY(math.pi / 2)))[0] for x in np.linspace(-13.4, 13.4, 7)]
    return o + rot([lt(WOODP, [(0, -10), (2.5, -10), (2.5, 14), (0, 14)], 6), lt(CREAM, [(0, -16), (2.5, -10), (0, -10)], 6), lt(BLK4, [(0, -17), (0.9, -14.6), (0, -14)], 6), lt(CLNS, [(0, 14), (2.7, 14), (2.7, 17), (0, 17)], 8), lt(REDK, [(0, 17), (2.5, 17), (2.5, 20), (0, 21)], 8)], M(T(12.5, -7, 6), RZ(-0.52)))
@new
def pmail():  # an envelope open, its letter half out, the Institute's seal on the flap
    o = [bx(CREAM, 0, -7, -1.6, 44, 26, 1.6, 0.3), rot([bx(R_('lett', 0xfaf6e6, 'paper', wear=0.0, grime=0.0), 0, 4, -0.2, 35, 30, 0.8, 0.2)], RZ(0.03))[0]] + [bx(NAVY, 0 if i < 2 else -4, 14.2 - i * 4.2, 0.5, 26 if i < 2 else 18, 1.7, 0.5, 0) for i in range(3)]
    D = R_('envd', 0xd8c890, 'paper', wear=0.0, grime=0.1); L = R_('envl', 0xeadcaa, 'paper', wear=0.0, grime=0.1); o += [sl(D, [(-22, -20), (-22, 6), (-1, -8)], 0.5, 1.6, 0.2), sl(D, [(22, -20), (1, -8), (22, 6)], 0.5, 1.6, 0.2), sl(L, [(-22, -20.2), (22, -20.2), (3, -5.0), (-3, -5.0)], 1.4, 2.8, 0.3)]
    return o + [tn(REDK, [(0, 2.6), (5.0, 2.6), (5.0, 3.8), (4, 4.6), (0, 4.6)], 18, T(0, -8.6, 0)), bx(YELK, 0, -8.6, 4.8, 2.2, 5, 0.6, 0.1)]
@new
def psettings():  # the machine's control panel: three sliders, three colours, and the screwdriver
    o = [bx(PC, 0, 0, -3, 42, 36, 7, 1.4), sl(PCD, chamfer(36, 30, 1), 0.2, 0.9)]
    for x, y, m in ((-11.4, 5.5, REDK), (0, -6, YELK), (11.4, 1.5, BLUK)): o += [bx(BLK4, x, 0, 1.0, 2.8, 25, 1.0, 0), bx(m, x, y, 4.0, 9.0, 6.4, 6.0, 0.8), bx(CREAM, x, y, 7.2, 9.0, 1.2, 0.5, 0)]
    return o + rot(screwdriver(GRNK), M(T(6, -15, 9), RZ(-1.18)))
@new
def play():  # one key of a tape deck, pressed so often its corners shine
    return [bx(PCD, 0, -8, -4, 42, 20, 24, 1.0), bx(BLK4, 0, -5, -3, 35, 20, 17, 0.6), rot([bx(BLK4, 0, 0, 0, 33, 30, 9, 2.0), sl(GRN, [(-8, -9.4), (-8, 9.4), (10.5, 0)], 4.2, 5.4, 0.5)], M(T(0, 7, 1), RX(-0.35)))][0:2] + rot([bx(R_('keyt', 0x43474c, 'bake', wear=0.0), 0, 0, 0, 34, 28, 9, 2.0), sl(GRN, [(-7.6, -9.4), (-7.6, 9.4), (10.5, 0)], 4.2, 5.6, 0.5)], M(T(0, 6, 3), RX(-0.35)))
@new
def key():  # a steel door key on a red fibre tag with its room number
    K = [sl(CLNS, circ(9.6, 8, 0, 12), -2.2, 2.2, 0.8, [(circ(4.6, 16, 0, 12), None)]), bx(CLNS, 0, -8, 0, 5.0, 26, 4.2, 0.7), bx(CLNS, 5.0, -18.4, 0, 8, 4.4, 3.8, 0.5), bx(CLNS, 4.4, -11.6, 0, 6.6, 3.8, 3.8, 0.5)]
    return rot(K, RZ(-0.62)) + rot([sl(REDK, chamfer(15, 23, 3.4, 0, -11), -1.3, 1.3, 0.5, [(circ(2.0, 12, 0, -3), None)]), sl(CREAM, rect(9, 8, 0, -13), 1.2, 1.7), bx(NAVY, 0, -13, 1.9, 2.4, 5.6, 0.4, 0)], M(T(12, 9, -3), RZ(0.30))) + [tor(CLNS, 4.6, 1.1, 10.4, 11.6, 0)]
@new
def scale():  # a spring scale from the lab: the pan, the dial, the feet
    return [sl(GRNK, [(-15, -20), (15, -20), (11, 8), (-11, 8)], -9, 9, 1.4), tn(CLNS, [(0, 9), (11.4, 9), (11.4, 10.4), (0, 10.4)], 32, T(0, -6, 0)), tn(CREAM, [(0, 10), (9.8, 10), (9.8, 11), (0, 11)], 32, T(0, -6, 0)), cy(CLNS, 0, 11, 0, 3.0, 7), lt(CLNS, [(0, 13), (13, 13), (20, 17), (20, 19.6), (18, 19.6), (12.4, 15.6), (0, 15.6)], 32)] + rot([bx(REDK, 0, 3.0, 11.6, 1.9, 9, 0.8, 0)], M(T(0, -6, 0), RZ(-0.7))) + [rot([bx(BLK4, 0, 7.8, 11.2, 1.5, 2.6, 0.5, 0)], M(T(0, -6, 0), RZ(a)))[0] for a in np.arange(0, 6.2, math.pi / 3)] + [bx(BLK4, x, -21.4, 0, 6, 3, 14, 0.4) for x in (-11, 11)]
@new
def credit():  # the Institute's token: cut steel, its green mark let into it
    return [sl(CLNS, [(19.4 * math.cos(a), 19.4 * math.sin(a)) for a in np.arange(8) * math.pi / 4 + math.pi / 8], -2.8, 2.8, 1.2), sl(PCD, circ(14.8, 32), 2.6, 3.2), sl(GRNK, circ(13.2, 32), 2.8, 4.2, 0.4), sl(YELK, rect(6.0, 15.4), 4.0, 5.2, 0.3)]
@new
def gauge():  # a panel meter off a boiler: black flange, plain dial, the red it must not reach
    o = [sl(BLK4, chamfer(42, 42, 8), -5, 0, 1.2), tn(CLNS, [(0, -1), (18, -1), (18, 3), (16, 4), (0, 4)], 40), tn(CREAM, [(0, 3.6), (15, 3.6), (15, 4.4), (0, 4.4)], 40)]; o += [rot([bx(BLK4, 0, 12.2, 4.6, 1.9, 4.4, 0.6, 0)], RZ(a))[0] for a in np.linspace(2.2, -0.6, 6)] + [rot([bx(REDK, 0, 12.0, 4.6, 4.8, 5.0, 0.7, 0)], RZ(a))[0] for a in (-1.05, -1.4, -1.75, -2.1)]
    return o + rot([sl(BLK4, [(-2.2, -5), (2.2, -5), (0.8, 12), (-0.8, 12)], 5, 6.2, 0.2)], RZ(-0.62)) + [cy(BLK4, 0, 0, 6, 3.4, 2, 'z', 0.4)] + [cy(CLNS, x, y, 0.4, 2.0, 1.2, 'z', 0.3) for x in (-16.4, 16.4) for y in (-16.4, 16.4)]
@new
def lens():  # a reading glass: a steel hoop, thick pale glass, a black handle
    return rot([sl(CLNS, circ(15.6, 40, 0, 8), -2.4, 2.4, 0.9, [(circ(12.2, 36, 0, 8), None)]), sl(GLSB, circ(12.6, 36, 0, 8), -0.8, 0.8), cy(CLNS, 0, -9.6, 0, 2.6, 6), lt(BLK4, [(0, -31), (3.4, -31), (4.4, -29), (3.8, -20), (4.2, -13), (3.0, -12), (0, -12)], 18)] + stroke(R_('glint', 0xffffff, 'paper', wear=0.0), [(-7.4, 9), (-5.6, 14), (-1, 16.6)], 2.2, 0.8, 1.2), RZ(0.70))
@new
def blueprint():  # a plan unrolled, one end still curled
    o = [bx(BLUEP, 0, -1, 0, 38, 34, 1.4, 0.2), rot([lt(BLUEP, [(0, -19.4), (3.6, -19.4), (3.6, 19.4), (0, 19.4)], 20)], M(T(0, 17, 2.4), RZ(math.pi / 2)))[0], rot([lt(LINEW, [(0, -20), (2.0, -20), (2.0, 20), (0, 20)], 14)], M(T(0, 17, 2.4), RZ(math.pi / 2)))[0]]
    return o + stroke(LINEW, [(-14, -13), (-14, 9), (3, 9), (3, 1), (14, 1), (14, -13), (-14, -13)], 1.9, 0.7, 1.3) + stroke(LINEW, [(-14, -3), (-5, -3)], 1.9, 0.7, 1.3) + stroke(LINEW, [(3, -13), (3, -7)], 1.9, 0.7, 1.3) + stroke(LINEW, [(8, 8), (14, 8)], 1.9, 0.7, 1.3)
@new
def clock():  # the clock of every office of the Institute, a little after ten
    o = [tn(BLK4, [(0, -5), (20.6, -5), (21.6, -3), (21.6, 3), (20, 5), (17.4, 5), (17.4, 2), (0, 2)], 44), tn(CREAM, [(0, 1.6), (17.6, 1.6), (17.6, 2.6), (0, 2.6)], 44)]
    o += [rot([bx(BLK4, 0, 14.0, 2.9, 2.3 if k % 3 == 0 else 1.5, 4.6 if k % 3 == 0 else 2.6, 0.6, 0)], RZ(k * math.pi / 6))[0] for k in range(12)]
    return o + rot([bx(BLK4, 0, 4.2, 3.6, 2.8, 11.0, 0.8, 0.1)], RZ(0.98)) + rot([bx(BLK4, 0, 5.8, 4.4, 2.2, 14.6, 0.8, 0.1)], RZ(-0.95)) + rot([bx(REDI, 0, 3.6, 5.2, 1.2, 18.0, 0.6, 0)], RZ(2.6)) + [cy(REDI, 0, 0, 5.6, 2.2, 1.2, 'z', 0.2)]
STEEL4 = R_('steel4', 0x9aa6b0, 'metal', wear=0.0, metal=0.2); STEELD = R_('steeld', 0x5e6a76, 'metal', wear=0.0, metal=0.2); BRASS4 = R_('brass4', 0xb08a3c, 'metal', wear=0.0, metal=0.2); BOARD = R_('board4', 0x1f7046, 'bake', wear=0.0)
@new
def wrench():  # a combination spanner: the open jaw at one end, the ring at the other, the grip let into its shank
    J = [(-5, -2), (-10.5, 3), (-11.5, 10), (-8.5, 16.5), (-4.4, 18), (-4.4, 7.4), (0, 4.6), (4.4, 7.4), (4.4, 18), (8.5, 16.5), (11.5, 10), (10.5, 3), (5, -2)]
    return rot(rot([sl(STEEL4, J, -3.0, 3.0, 1.0)], M(T(0, 17, 0), RZ(-0.26))) + [sl(STEEL4, [(-4.2, -17), (4.2, -17), (3.4, 0), (4.6, 17), (-4.6, 17), (-3.4, 0)], -2.2, 2.2, 0.8), sl(STEELD, chamfer(3.0, 22, 1.2, 0, 0), 2.0, 2.7), sl(STEEL4, circ(8.8, 28, 0, -22), -3.2, 3.2, 1.0, [(circ(4.9, 6, 0, -22), None)])], RZ(-0.72))
@new
def lattice():  # a relay card out of the Institute's switchboard: three relays, a coil, the gilt fingers it plugs in by
    o = [bx(BOARD, 0, 1, -1, 44, 32, 2.6, 0.4)] + [bx(BRASS4, x, -17.4, -0.6, 3.6, 6, 2.2, 0.1) for x in np.linspace(-17, 17, 6)]
    for x, m in ((-13.4, BLK4), (0, BLUK), (13.4, BLK4)): o += [bx(m, x, 7.4, 4.4, 10.4, 13, 9.4, 0.8), bx(CREAM, x, 9.4, 9.2, 6.4, 3.6, 0.5, 0)]
    o += [bx(YELK, -14, -6.4, 2.6, 10, 5.6, 5, 0.7), bx(REDK, 14.6, -6.4, 2.0, 8.4, 4.0, 4, 0.7)] + rot([lt(R_('cop4', 0xc06a30, 'metal', wear=0.0, metal=0.2), [(0, -5), (4.2, -5), (4.2, 5), (0, 5)], 18), cy(BLK4, 0, -5.8, 0, 5.2, 1.6), cy(BLK4, 0, 5.8, 0, 5.2, 1.6)], M(T(1, -6.2, 4.4), RZ(math.pi / 2)))
    return o
@new
def cage():  # a box trap: wire on a steel frame, its door up on the trigger
    o = [bx(STEELD, 0, -13, 0, 44, 2.6, 24, 0.5)] + [bx(STEELD, x, 0, z, 2.6, 26, 2.6, 0.3) for x in (-20.6, 20.6) for z in (-10.6, 10.6)] + [bx(STEELD, 0, 12.6, z, 44, 2.6, 2.6, 0.3) for z in (-10.6, 10.6)] + [bx(STEELD, x, 12.6, 0, 2.6, 2.6, 22, 0.3) for x in (-20.6, 20.6)]
    o += [bx(STEEL4, x, 0, 10.8, 1.5, 25, 1.4, 0) for x in np.linspace(-14, 14, 5)] + [bx(STEEL4, x, 0, -10.8, 1.5, 25, 1.4, 0) for x in np.linspace(-14, 14, 5)] + [bx(STEEL4, 0, 0, 11.2, 42, 1.5, 1.2, 0)] + [bx(STEEL4, x, 12.8, 0, 1.5, 1.4, 21, 0) for x in np.linspace(-14, 14, 5)]
    return o + rot([bx(REDK, 0, 7, 0, 1.8, 15, 21, 0.4)], M(T(21.4, 13, 0), RZ(-0.9))) + [bx(YELK, -6, -9.6, 0, 10, 4.2, 9, 0.8)] + [tb(STEEL4, [(-6, 13.6, 0), (-6, 20, 0), (6, 20, 0), (6, 13.6, 0)], 1.4, 24, 8)]
@new
def plug():  # a cable's own plug: a black body, three flat pins, the yellow lead
    o = [bx(BLK4, 0, 4, 0, 28, 21, 17, 3.4), sl(BLK4, [(-9, -13), (9, -13), (13, -5), (-13, -5)], -6.6, 6.6, 1.4), bx(PCD, 0, 4, 8.8, 15, 9, 0.8, 0.2)] + [bx(BRASS4, x, 19.6, 0, 4.4, 12, 3.0, 0.4) for x in (-8.4, 8.4)] + [bx(STEEL4, 0, 20.6, -3, 4.0, 14, 3.0, 0.4)]
    return rot(o + [cy(BLK4, 0, -14.6, 0, 5.0, 4.4), tb(YELK, [(0, -14, 0), (0, -21, 0), (6, -25, 1), (14, -22, 1), (18, -14, 1)], 2.7, 40, 10)], RZ(0.30))
