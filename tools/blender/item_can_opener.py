"""The can opener (item 'can_opener'): a butterfly can opener lying flat. Two pressed-steel arms with black plastic
grips, the cutting wheel and the toothed feed wheel at the head, the winged turning key on top; chrome gone dull,
food grime and rust in the head. Item frame: flat in the floor plane, the head at +x, the grips at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
parts = []
for s_ in (1, -1):                                  # the arms: pressed steel strips, joined at the head
    path = [(0.03, 0, s_ * 0.004), (0.0, 0, s_ * 0.007), (-0.06, 0, s_ * 0.0105), (-0.135, 0, s_ * 0.0125)]
    a = sweep('arm', path, lambda t: ellipse(0.0072, 0.0016, 12, sq=4), n=16)
    xform(a, T(0, s_ * 0.0018, 0))
    parts.append(a)
hp = [(0.012, 0, -0.012), (0.04, 0, -0.012), (0.046, 0, 0.0), (0.04, 0, 0.012), (0.012, 0, 0.012)]
plate = cyl('plate', (0.03, 0, 0.0), 0.016, 0.0034, 28, bevel=0.0006)
dense(plate, 0.004)
steel = join(parts + [plate], 'steel')
shade(steel, sharp=math.radians(35))
def scol(g, n):
    c = hexmix(0x6e767c, 0x8a9298, smooth(-0.6, 0.6, nz(g * [0.1, 1, 1], 900, 170)))
    grime = smooth(0.2, 0.7, nz(g, 200, 171, 2)) * smooth(0.0, 0.03, g[:, 0]) * 0.5
    return c + (C(0x5a3a22) - c) * grime[:, None]
paint(steel, scol, edge=0xc0c8cc)
give(steel, M_CHROME)
grips = []
for s_ in (1, -1):
    path = [(-0.04, 0, s_ * 0.0092), (-0.09, 0, s_ * 0.0115), (-0.142, 0, s_ * 0.0128)]
    gr = sweep('grip', path, lambda t: ellipse(0.0098 + 0.0012 * math.sin(t * math.pi), 0.0052, 18, sq=2.6), n=24)
    grips.append(gr)
grip = join(grips, 'grips')
shade(grip)
paint(grip, lambda g, n: hexmix(0x161718, 0x242628, 0.5 + 0.4 * nz(g, 400, 172)), edge=0x55595d)
give(grip, M_PLASTIC)
# the key: a winged butterfly on top of the head, the wheels below
key = extrude('key', [(-0.0045, -0.024), (0.0045, -0.024), (0.006, -0.006), (0.006, 0.006), (0.0045, 0.024), (-0.0045, 0.024), (-0.006, 0.006), (-0.006, -0.006)], 0.0035, bevel=0.0012, segs=2)
xform(key, T(0.03, 0.0042, 0))
dense(key, 0.005)
hub = cyl('hub', (0.03, 0.0035, 0), 0.0055, 0.004, 18, bevel=0.0006)
wheel = cyl('wheel', (0.03, -0.004, 0), 0.0085, 0.0018, 24, bevel=0.0003)
feed = cyl('feed', (0.03, -0.006, 0), 0.0062, 0.002, 18)
displace(feed, lambda g, n: -0.0007 * smooth(0.5, 0.2, np.abs(n[:, 1])) * smooth(0.3, 0.7, np.sin(np.arctan2(g[:, 2], g[:, 0] - 0.03) * 12) ** 2))
kw = join([key, hub, wheel, feed], 'key')
shade(kw, sharp=math.radians(40))
paint(kw, lambda g, n: hexmix(0x5e666c, 0x8a9298, smooth(0.0, 0.9, np.abs(n[:, 1]))), edge=0xd0d6da)
give(kw, M_STEEL)
m = join([steel, grip, kw], 'main')
budget(m)
ground([m])
finish([m], 384, 160, 'can_opener', angle=70)
