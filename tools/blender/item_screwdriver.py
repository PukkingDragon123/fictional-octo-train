"""The screwdriver (item 'screwdriver'): a 6 mm flat screwdriver lying on its side. A two-part handle: a hard red
core with black rubber in its six flutes, a domed butt, a hex bolster at the front so it does not roll; a chrome-
vanadium shaft gone dull and scratched, the tip forged flat and ground, chewed at the corners, with paint flecks.
Item frame: along x, the handle at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
prof = [(0.0, -0.118), (0.0075, -0.1178), (0.0118, -0.1155), (0.0138, -0.111), (0.0146, -0.1), (0.0152, -0.07),
        (0.0146, -0.04), (0.0132, -0.026), (0.0122, -0.02), (0.0124, -0.016), (0.0110, -0.012), (0.0085, -0.009), (0.0072, -0.004), (0.0, -0.003)]
hd = turned('handle', prof, 36, flutes=6, fdepth=0.13, frange=(-0.106, -0.024))
shade(hd)
def hcol(g, n):
    a = np.arctan2(g[:, 2], g[:, 1])
    fl = smooth(0.62, 0.8, np.cos(a * 6) * 0.5 + 0.5) * smooth(-0.106, -0.1, g[:, 0]) * smooth(-0.024, -0.03, g[:, 0])
    red = hexmix(0xa01a14, 0xbc2a1e, smooth(-0.5, 0.5, nz(g, 300, 100)))
    blk = hexmix(0x161718, 0x242628, smooth(-0.5, 0.5, nz(g, 700, 101)))
    c = blk + (red - blk) * fl[:, None]
    c = np.where((g[:, 0] < -0.104)[:, None], blk, c)
    grime = smooth(0.2, 0.8, nz(g, 150, 102, 2)) * 0.3
    return c + (C(0x3a2a20) - c) * grime[:, None]
paint(hd, hcol, edge=0x707478)
give(hd, M_RUBBER)
# the hex bolster
hx = loft('hex', np.linspace(-0.026, -0.016, 4), lambda x: [(p[0] * 0.0136, p[1] * 0.0136) for p in rounded_poly(6, 1.0, corner=0.12, per=2)])
shade(hx, sharp=math.radians(40))
paint(hx, lambda g, n: hexmix(0x1a1b1c, 0x2a2c2e, 0.5 + 0.3 * nz(g, 500, 103)), edge=0x6a6e72)
give(hx, M_PLASTIC)
# the shaft, flattening into the tip
sh = turned('shaft', [(0.0, -0.01), (0.0031, -0.0098), (0.0031, 0.098), (0.0034, 0.103), (0.0034, 0.112), (0.0, 0.1122)], 16)
dense(sh, 0.008)
g = get_co(sh)
t = smooth(0.096, 0.112, g[:, 0])
g[:, 1] *= 1 - 0.78 * t                                     # thin across (y)
g[:, 2] *= 1 + 0.32 * t                                     # spread wide (z)
set_co(sh, g); recalc(sh)
shade(sh, sharp=math.radians(35))
def scol(g, n):
    c = hexmix(0x6e767c, 0x8e969c, smooth(-0.6, 0.6, nz(g * [0.05, 1, 1], 1500, 104)))
    tip = smooth(0.104, 0.11, g[:, 0])
    c = c + (C(0x4a4c4e) - c) * (tip * 0.6)[:, None]
    fleck = smooth(0.72, 0.8, nz(g, 900, 105)) * smooth(0.05, 0.09, g[:, 0])
    return c + (C(0xd8d4c4) - c) * (fleck * 0.7)[:, None]
paint(sh, scol, edge=0xb8c0c6)
give(sh, M_STEEL)
m = join([hd, hx, sh], 'main')
budget(m)
ground([m])
finish([m], 384, 128, 'screwdriver', angle=70)
