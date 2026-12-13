"""The scissors (item 'scissors'): 20 cm household shears lying a little open. Two ground stainless blades, their
inner edges honed bright, the outer backs bevelled, crossing at a domed pivot screw with its nut beneath; moulded
black handles: a round thumb bow and a long finger bow, each over a steel shank, scuffed and dusty in the grooves.
Item frame: flat in the floor plane, blades toward +x, the bows at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
OPEN = math.radians(15)
X0, X1 = -0.016, 0.105
def mk_blade(name, s_):
    # both built with the edge toward +z; the lower one is mirrored afterwards
    def spine(x):
        t = (x - X0) / (X1 - X0)
        return -0.0105 + 0.0072 * smooth(0.12, 1.0, t) ** 0.8 + 0.0018 * smooth(0.95, 1.0, t)
    def edge(x):
        t = (x - X0) / (X1 - X0)
        return 0.0018 - 0.0010 * smooth(0.97, 1.0, t)
    def thick(u, x):
        t = (x - X0) / (X1 - X0)
        return (0.0022 - 0.0008 * t) * (1 - smooth(0.0, 0.25, u) * 0.45) * (1 - smooth(0.9, 1.0, u) * 0.35) + 0.0003
    b = blade_mesh(name, X0, X1, spine, edge, thick, nx=56, us=np.r_[np.linspace(0, 0.25, 4), np.linspace(0.35, 0.9, 5), np.linspace(0.94, 1, 3)], sharp=30)
    def col(g, n):
        u = blade_u(g, spine, edge)
        c = steel_col(g, u, bev=0.9, flats=(0x707a80, 0x8c949a), bright=(0xd0d8dc, 0xeef2f4), rust=0.3, seed=80 + s_)
        c = c + (C(0x6a7278) - c) * (smooth(0.2, 0.0, u) * 0.5)[:, None]
        return c
    paint(b, col, edge=0xffffff)
    give(b, M_STEEL)
    # the shank running back from the pivot to the bow (under the plastic)
    sh = sweep(name + 'sh', [(-0.014, 0, -0.001), (-0.03, 0, -0.004), (-0.048, 0, -0.008 + 0.002 * s_)], lambda t: ellipse(0.0035, 0.0011, 10, sq=4), n=12)
    paint(sh, lambda g, n: hexmix(0x7a8288, 0x9aa2a8, 0.5), edge=0xd0d6da)
    give(sh, M_STEEL)
    return b, sh
ba, sha = mk_blade('bladeA', 1)
bb, shb = mk_blade('bladeB', -1)
# the lower blade mirrored across z, so the two edges face each other; stacked in y; opened a little
for o in (bb, shb):
    xform(o, S(1, 1, -1)); recalc(o)
for o in (ba, sha):
    xform(o, M(T(0, 0.0013, 0), RY(-OPEN / 2)))
for o in (bb, shb):
    xform(o, M(T(0, -0.0013, 0), RY(OPEN / 2)))
# the bows: moulded plastic over the shanks
def bow(name, cx, cz, rx, rz, side):
    r = loop_ring(name, cx, cz, rx, rz, 0.0034, 0.0042, n=44, m=14, y=0.0, sq=2.4)
    neck = sweep(name + 'n', [(-0.008, 0, 0.0), (-0.024, 0, side * 0.006), (cx + rx * 0.7, 0, cz - side * rz * 0.5)],
                 lambda t: ellipse(0.0042 + 0.0012 * t, 0.0040 + 0.0004 * t, 16, sq=2.4), n=16)
    return join([r, neck], name)
bowA = bow('bowA', -0.058, 0.019, 0.016, 0.0125, 1)          # the finger bow, long
bowB = bow('bowB', -0.05, -0.016, 0.0115, 0.0115, -1)         # the thumb bow, round
xform(bowA, M(T(0, 0.0013, 0), RY(-OPEN / 2)))
xform(bowB, M(T(0, -0.0013, 0), RY(OPEN / 2)))
bows = join([bowA, bowB], 'bows')
shade(bows)
def bcol(g, n):
    c = hexmix(0x161819, 0x26292c, smooth(-0.5, 0.5, nz(g, 400, 84)))
    scuff = smooth(0.7, 0.85, nz(g * [1, 0.3, 1], 900, 85)) * 0.4
    c = c + (C(0x4a4e52) - c) * scuff[:, None]
    dust = smooth(0.3, 0.0, n[:, 1] + 0.2) * 0.25
    return c + (C(0x6a645a) - c) * dust[:, None]
paint(bows, bcol, edge=0x55595d)
give(bows, M_PLASTIC)
# the pivot: a domed screw on top, a nut below
scr = lathe('screw', [(0, -0.0012), (0.0042, -0.0012), (0.0042, 0.0004), (0.0034, 0.0012), (0.0018, 0.0016), (0, 0.0017)], 18)
xform(scr, T(0.0, 0.0026, 0.0))
slot = box('slot', (0.0, 0.0044, 0.0), (0.0094, 0.0012, 0.0009))
boolean(scr, slot)
nut = lathe('nut', [(0, 0.0012), (0.0038, 0.0012), (0.0038, -0.0008), (0, -0.0010)], 6)
xform(nut, T(0, -0.0026, 0))
piv = join([scr, nut], 'pivot')
shade(piv, sharp=math.radians(40))
paint(piv, lambda g, n: hexmix(0x9aa2a6, 0xd0d6da, smooth(0.2, 0.95, np.abs(n[:, 1]))), edge=0xffffff)
give(piv, M_CHROME)
m = join([ba, bb, sha, shb, bows, piv], 'main')
budget(m)
ground([m])
finish([m], 512, 192, 'scissors', angle=70)
