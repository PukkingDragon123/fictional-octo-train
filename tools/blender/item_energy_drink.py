"""The energy drink (item 'energy_drink'): a tall 500 ml can lying on its side. Drawn aluminium, the neck tapering
to the rim, a domed base; printed matt black with acid-green claw slashes and a lightning bolt, a silver band;
the ring pull on top; dents and scuffs to bare metal. Item frame: lying along x, the top at +x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
R, H = 0.0330, 0.168
prof = [(0.0, -0.084), (0.022, -0.0838), (0.0275, -0.0822), (0.031, -0.0795), (R, -0.074), (R, 0.064), (0.0300, 0.0735),
        (0.0262, 0.0795), (0.0262, 0.0815), (0.0272, 0.0828), (0.0262, 0.0842), (0.0, 0.0812)]
can = turned('can', prof, 40)
dense(can, 0.008)
def dents(g, n):
    d = np.exp(-(((g[:, 0] + 0.02) / 0.012) ** 2 + ((g[:, 2] - 0.02) / 0.012) ** 2)) * (g[:, 2] > 0)
    return -0.0025 * d * smooth(-0.07, -0.06, g[:, 0]) * smooth(0.06, 0.05, g[:, 0])
displace(can, dents)
shade(can)
def ccol(g, n):
    c = hexmix(0x8a9298, 0xa8b0b4, smooth(-0.5, 0.5, nz(g, 600, 200)))
    return c
paint(can, ccol, edge=0xc0c8cc)
art = canvas(256, 512, 0x121314)
shape(art, lambda u, v: (np.abs(v - 0.5) < 0.05).astype(float), 0x9aa2a8)
for k, off in enumerate((0.18, 0.26, 0.34)):
    shape(art, lambda u, v, off=off: ((np.abs((u - off) - (v - 0.15) * 0.35) < 0.018) & (v > 0.12) & (v < 0.88)).astype(float), 0x7cf020)
shape(art, lambda u, v: (((u - 0.62) * 3 + v * 0.8 > 0.45) & ((u - 0.62) * 3 + v * 0.8 < 0.62) & (v > 0.15) & (v < 0.85)).astype(float), 0xe8f040)
shape(art, lambda u, v: (((u - 0.86) ** 2 * 9 + (v - 0.5) ** 2) < 0.03).astype(float), 0x7cf020)
grunge(art, 0.1, 1)
img = decal_image('ed_art', art)
decal_uv_fn(can, lambda p, n: (((math.atan2(p[2], p[1]) / (2 * math.pi)) % 1.0, (p[0] + 0.07) / 0.134) if (-0.0722 < p[0] < 0.0622 and abs(n[0]) < 0.5) else None))
give(can, material('ed_can', grain=(800, 0.05), ao=(0.003, 0.4), wear=(0.52, 0.58, 0.7), surf='steel', decal=img))
# the ring pull on the lid (the lid faces +x)
tab = extrude('tab', [(-0.006, -0.004), (0.012, -0.0045), (0.014, 0.0), (0.012, 0.0045), (-0.006, 0.004), (-0.008, 0.0)], 0.0008, bevel=0.0003, segs=1)
xform(tab, M(T(0.0824, 0.004, 0), RZ(math.pi / 2)))
paint(tab, lambda g, n: hexmix(0x7cc020, 0x8ad02a, 0.5), edge=0xd0e080)
give(tab, M_PAINT)
m = join([can, tab], 'main')
budget(m)
ground([m])
finish([m], 384, 160, 'energy_drink', angle=70)
