"""The saw (item 'saw'): a 22-inch hand saw lying flat. A taper-ground steel blade, a curved breasted back, 8 teeth
to the inch set alternately, dull grey with brushed streaks, rust blooming toward the toe and pitch on the teeth; a
closed beech handle with a hand hole, its edges rounded, four brass saw screws, the varnish worn dark where the
hand sits. Item frame: flat in the floor plane, the teeth toward +z, the handle at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
X0, X1 = -0.16, 0.39
def back(x):
    t = (x - X0) / (X1 - X0)
    return -0.062 + 0.034 * t + 0.006 * math.sin(t * math.pi)       # the breasted back
EDGE = 0.052
teeth = []
P = 0.00318
x = X1
while x > X0 + 0.004:
    teeth += [(x, EDGE), (x - P * 0.62, EDGE + 0.0036)]
    x -= P
outline = [(X0, back(X0))] + [(xx, back(xx)) for xx in np.linspace(X0, X1, 24)[1:]] + [(X1, EDGE)] + teeth + [(X0, EDGE)]
blade = extrude('blade', outline[::-1], 0.0009)
xform(blade, T(0, -0.00045, 0))
shade(blade, sharp=math.radians(30))
def blcol(g, n):
    c = hexmix(0x4e565c, 0x646c72, smooth(-0.6, 0.6, nz(g * [0.03, 1, 1], 1200, 140)))
    t = (g[:, 0] - X0) / (X1 - X0)
    rust = smooth(0.35, 0.75, nz(g, 90, 141, 2) + t * 0.5 - 0.2) * 0.75
    c = c + (hexmix(0x5a3018, 0x7e4422, smooth(-0.5, 0.5, nz(g, 400, 142))) - c) * rust[:, None]
    tooth = smooth(EDGE - 0.0045, EDGE - 0.002, g[:, 2])
    c = c + (hexmix(0xa8b0b4, 0xc8ced2, smooth(-0.5, 0.5, nz(g, 2000, 146))) - c) * tooth[:, None]      # the set teeth, filed bright
    c = c * (1 - 0.35 * smooth(0.0045, 0.0, np.abs(g[:, 2] - (EDGE - 0.0055))))[:, None]             # the gullet line below them
    return c
paint(blade, blcol, edge=0xa8b0b6)
give(blade, M_STEEL)
# the handle: a closed grip, its outline in the floor plane, the hand hole cut through
ho = [(-0.15, -0.075), (-0.2, -0.084), (-0.248, -0.076), (-0.272, -0.05), (-0.276, 0.0), (-0.268, 0.05), (-0.25, 0.076),
      (-0.205, 0.082), (-0.155, 0.074), (-0.136, 0.06), (-0.128, 0.03), (-0.126, -0.01), (-0.13, -0.05)]
hd = extrude('handle', ho, 0.022, bevel=0.0065, segs=3)
xform(hd, T(0, -0.011, 0))
hole = [(-0.172, -0.036), (-0.2, -0.042), (-0.228, -0.034), (-0.238, -0.008), (-0.234, 0.026), (-0.22, 0.044),
        (-0.196, 0.046), (-0.176, 0.036), (-0.168, 0.004), (-0.168, -0.022)]
hc = extrude('hole', hole, 0.06, bevel=0.0, segs=1)
xform(hc, T(0, -0.03, 0))
dense(hd, 0.01)
boolean(hd, hc)
bevel_mod(hd, 0.004, 2, angle=0.7)
shade(hd)
def wood(g, n):
    grain = nz(g * [0.15, 1, 0.4], 900, 143) + 0.3 * nz(g, 200, 144)
    c = hexmix(0x7e4e28, 0x9a663a, smooth(-0.7, 0.7, grain))
    worn = np.exp(-(((g[:, 0] + 0.2) / 0.04) ** 2 + ((g[:, 2] - 0.068) / 0.02) ** 2))
    c = c + (C(0x4a2e18) - c) * (worn * 0.5 + smooth(0.4, 0.9, nz(g, 120, 145, 2)) * 0.2)[:, None]
    return c
paint(hd, wood, edge=0xd4a870)
give(hd, M_HWOOD)
scr = []
for (x, z) in ((-0.138, -0.045), (-0.134, -0.005), (-0.14, 0.036), (-0.17, 0.064)):
    for s_ in (1, -1):
        scr.append(rivet('scr', x, s_ * 0.0108, z, 0.0055, up=s_, h=0.0012, ring=True))
scr = join(scr, 'screws')
shade(scr, sharp=math.radians(50))
paint(scr, lambda g, n: hexmix(0x9a7432, 0xc8a04a, smooth(0.2, 0.95, np.abs(n[:, 1]))), edge=0xf0d890)
give(scr, M_BRASS)
m = join([blade, hd, scr], 'main')
budget(m)
ground([m])
finish([m], 512, 192, 'saw', angle=70, spikes=0.8)
