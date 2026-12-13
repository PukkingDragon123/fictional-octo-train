"""The flashlight (item 'flashlight'): a two-cell aluminium torch lying on its side. Dark hard-anodised body with a
diamond-knurled grip band, the anodising worn silver on every edge; a wider head with cooling fins, a bare steel
crenellated bezel and a glass lens over a faceted reflector; a black rubber tail switch, a split lanyard ring.
Item frame: along x, the tail at -x, the head at +x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
prof = [(0.0, -0.1), (0.0105, -0.1), (0.0128, -0.098), (0.0128, -0.088), (0.0122, -0.086), (0.0122, -0.03), (0.0128, -0.028),
        (0.0128, -0.022), (0.0140, -0.018), (0.0160, -0.008), (0.0168, 0.004)]
x = 0.0045
while x < 0.026:                                            # the cooling fins: a sawtooth of rings
    rr = 0.0168 + (0.0187 - 0.0168) * (x - 0.004) / 0.026
    prof += [(rr - 0.0011, x), (rr, x + 0.0008), (rr, x + 0.0018), (rr - 0.0011, x + 0.0026)]
    x += 0.0036
prof += [(0.0188, 0.028), (0.0190, 0.03), (0.0196, 0.034), (0.0196, 0.044), (0.0150, 0.0442), (0.0150, 0.043), (0.0, 0.043)]
body = turned('body', prof, 40)
dense(body, 0.005)
grip = turned('grip', [(0.0122, -0.081), (0.0129, -0.0802), (0.0129, -0.0378), (0.0122, -0.037)], 40)
grip.data.materials.clear()
dense(grip, 0.005)
shade(body, sharp=math.radians(40))
def bcol(g, n):
    c = hexmix(0x26292c, 0x34383c, smooth(-0.5, 0.5, nz(g, 400, 110)))
    x = g[:, 0]
    c = np.where(((x > 0.0305) & (x < 0.0445))[:, None], hexmix(0x7a8288, 0xa4acb2, 0.5 + 0.4 * nz(g, 900, 111)), c)   # bare bezel
    tail = x < -0.0865
    c = np.where(tail[:, None], hexmix(0x141516, 0x202224, 0.5), c)
    return c
paint(body, bcol, edge=0xb8c0c6)
give(body, material('fl_anod', grain=(800, 0.06), ao=(0.003, 0.5), wear=(0.51, 0.55, 0.95), surf='steel'))
# the crenellations: notches round the bezel's front rim
for k in range(6):
    a = k / 6 * 2 * math.pi
    cut_ = box('cren', (0.0435, math.cos(a) * 0.0195, math.sin(a) * 0.0195), (0.006, 0.006, 0.006), m=RX(a))
    boolean(body, cut_)
# the lens and reflector, set into the head's face
lens = turned('lens', [(0.0, 0.0425), (0.0152, 0.0425), (0.0152, 0.0428), (0.0, 0.0429)], 32)
refl = turned('refl', [(0.004, 0.034), (0.0148, 0.0424), (0.0148, 0.0426), (0.0, 0.0426)], 32)
gl = join([lens], 'lens')
paint(gl, lambda g, n: hexmix(0x9ab4c4, 0xd0e4ee, smooth(-0.5, 0.5, nz(g, 900, 112))), edge=0xffffff)
give(gl, M_GLASSI)
paint(refl, lambda g, n: hexmix(0x8a9298, 0xc0c8cc, 0.5 + 0.5 * np.sin(np.arctan2(g[:, 2], g[:, 1]) * 12)), edge=0xffffff)
give(refl, M_CHROME)
# the tail switch boot and the lanyard ring
boot = turned('boot', [(0.0, -0.1045), (0.0068, -0.1045), (0.0088, -0.103), (0.0096, -0.1), (0.0096, -0.0995), (0.0, -0.0995)], 20)
paint(boot, lambda g, n: hexmix(0x111213, 0x1c1d1e, 0.5 + 0.4 * nz(g, 600, 113)), edge=0x404448)
give(boot, M_RUBBER)
ring = loop_ring('ring', -0.106, 0.0, 0.0075, 0.0075, 0.0007, 0.0007, n=24, m=8, y=0.0)
xform(ring, M(T(-0.106, 0, 0.0095), RX(math.pi / 2), T(0.106, 0, 0)))
paint(ring, lambda g, n: hexmix(0x7a8288, 0xa8b0b4, 0.5), edge=0xd0d6da)
give(ring, M_STEEL)
shade(grip, sharp=math.radians(40))
paint(grip, lambda g, n: hexmix(0x1e2124, 0x2a2e32, 0.5 + 0.4 * nz(g, 300, 114)), edge=0xa8b0b6)
give(grip, material('fl_knurl', grain=(900, 0.08), ao=(0.003, 0.5), wear=(0.51, 0.55, 0.9), surf='steel', weave=(0.0016, 0.35)))
m = join([body, grip, gl, refl, boot, ring], 'main')
budget(m)
ground([m])
finish([m], 384, 128, 'flashlight', angle=70)
