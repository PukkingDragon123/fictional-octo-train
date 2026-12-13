"""The first aid kit (item 'first_aid_kit'): a hard red plastic case lying flat. A ribbed lid with a raised white
cross panel, two grey snap latches and a fold-down carry handle on the front edge, a hinge along the back, the
seam between lid and base; scuffed pale on the corners, grimy in the ribs. Item frame: lying flat, the handle
toward +z."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
LX, LZ, HB, HL = 0.24, 0.17, 0.045, 0.028
base = box('base', (0, HB / 2, 0), (LX, HB, LZ), bevel=0.01, segs=3)
lid = box('lid', (0, HB + HL / 2 + 0.001, 0), (LX + 0.002, HL, LZ + 0.002), bevel=0.012, segs=3)
dense(base, 0.012); dense(lid, 0.01)
def ribs(g, n):
    top = smooth(0.7, 0.95, n[:, 1])
    panel = (np.abs(g[:, 0]) < 0.07) & (np.abs(g[:, 2]) < 0.05)
    return 0.0012 * top * panel + (-0.0008 * smooth(0.6, 0.9, np.abs(np.sin(g[:, 0] * 2 * math.pi / 0.012))) * top * ~panel)
displace(lid, ribs)
case = join([base, lid], 'case')
shade(case, sharp=math.radians(40))
def ccol(g, n):
    c = hexmix(0xa4161a, 0xb82024, 0.5 + 0.4 * nz(g, 200, 290))
    seam = smooth(0.0015, 0.0, np.abs(g[:, 1] - HB - 0.0005))
    c = c * (1 - 0.55 * seam)[:, None]
    top = n[:, 1] > 0.7
    cross = top & (((np.abs(g[:, 0]) < 0.018) & (np.abs(g[:, 2]) < 0.045)) | ((np.abs(g[:, 0]) < 0.055) & (np.abs(g[:, 2]) < 0.015)))
    panel = top & (np.abs(g[:, 0]) < 0.07) & (np.abs(g[:, 2]) < 0.05) & ~cross
    c = np.where(cross[:, None], C(0xeeeae4) * np.ones_like(c), c)
    c = np.where(panel[:, None], c * 0.85, c)
    grime = smooth(0.3, 0.8, nz(g, 120, 291, 2)) * 0.25
    return c + (C(0x3a2420) - c) * grime[:, None]
paint(case, ccol, edge=0xe07a70)
give(case, M_PLASTIC)
# latches, handle, hinge
parts = []
for x in (-0.07, 0.07):
    l = box('latch', (x, HB + 0.002, LZ / 2 + 0.004), (0.03, 0.022, 0.008), bevel=0.0025, segs=2)
    dense(l, 0.005); parts.append(l)
hpath = [(-0.045, HB - 0.006, LZ / 2 + 0.003), (-0.04, HB - 0.016, LZ / 2 + 0.012), (0.04, HB - 0.016, LZ / 2 + 0.012), (0.045, HB - 0.006, LZ / 2 + 0.003)]
parts.append(sweep('handle', hpath, lambda t: ellipse(0.006, 0.004, 12), n=20))
hinge = cyl('hinge', (0, HB + 0.001, -LZ / 2 - 0.003), 0.004, LX * 0.8, 16, axis='x')
parts.append(hinge)
hw = dense(join(parts, 'hardware'), 0.012)
shade(hw, sharp=math.radians(40))
paint(hw, lambda g, n: hexmix(0x5a5e62, 0x6e7276, 0.5 + 0.4 * nz(g, 400, 292)), edge=0xa8acb0)
give(hw, M_PLASTIC)
m = join([case, hw], 'main')
budget(m)
ground([m])
finish([m], 512, 192, 'first_aid_kit', angle=70)
