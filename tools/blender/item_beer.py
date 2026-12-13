"""The beer (item 'beer'): a brown glass longneck lying on its side. Thick amber-brown glass with the beer showing
darker inside and a lighter air line along the top; a cream paper body label with a red band and a gold oval
crest, a matching neck label; a crimped steel crown cap; scuffs on the shoulder. Item frame: along x, the cap at +x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
prof = [(0.0, -0.118), (0.024, -0.1178), (0.0298, -0.114), (0.0304, -0.108), (0.0304, -0.02), (0.029, -0.008), (0.022, 0.012),
        (0.0145, 0.04), (0.0128, 0.06), (0.0128, 0.088), (0.0142, 0.091), (0.0142, 0.095), (0.0, 0.095)]
bt = turned('bottle', prof, 36)
dense(bt, 0.008)
shade(bt)
def gcol(g, n):
    c = hexmix(0x3a1a08, 0x4e260c, smooth(-0.5, 0.5, nz(g, 300, 210)))
    air = smooth(0.012, 0.022, g[:, 1]) * smooth(-0.04, -0.02, g[:, 0])
    c = c + (C(0x7a4416) - c) * (air * 0.6)[:, None]
    hl = smooth(0.7, 0.95, n[:, 1]) * 0.35
    c = c + (C(0xa8703a) - c) * hl[:, None]
    scuff = smooth(0.72, 0.8, nz(g, 900, 211)) * smooth(-0.02, 0.0, g[:, 0]) * 0.5
    return c + (C(0x8a7a6a) - c) * scuff[:, None]
paint(bt, gcol, edge=0x9a6a3a)
art = canvas(256, 512, 0xe4d8b8)
rect(art, 0.0, 0.0, 1.0, 0.16, 0x9a1a14); rect(art, 0.0, 0.84, 1.0, 1.0, 0x9a1a14)
rect(art, 0.0, 0.16, 1.0, 0.19, 0xc8a040); rect(art, 0.0, 0.81, 1.0, 0.84, 0xc8a040)
shape(art, lambda u, v: (((u - 0.25) / 0.12) ** 2 + ((v - 0.5) / 0.26) ** 2 < 1).astype(float), 0xc8a040)
shape(art, lambda u, v: (((u - 0.25) / 0.1) ** 2 + ((v - 0.5) / 0.22) ** 2 < 1).astype(float), 0x6a1410)
shape(art, lambda u, v: ((np.abs(v - 0.5) < 0.03) & (u > 0.45) & (u < 0.9)).astype(float) * 0.8, 0x3a2a1a)
shape(art, lambda u, v: ((np.abs(v - 0.62) < 0.015) & (u > 0.5) & (u < 0.85)).astype(float) * 0.6, 0x3a2a1a)
shape(art, lambda u, v: ((np.abs(v - 0.62) < 0.015) & (u > 0.75 + 0 * u) & (u < 0.76)).astype(float) * 0, 0x000000)
grunge(art, 0.12, 2)
img = decal_image('beer_label', art)
def luv(p, n):
    a = (math.atan2(p[2], p[1]) / (2 * math.pi)) % 1.0
    if -0.095 < p[0] < -0.03: return (a, (p[0] + 0.095) / 0.065)
    return None
decal_uv_fn(bt, luv)
give(bt, material('beer_glass', grain=(900, 0.03), ao=(0.003, 0.35), surf='glass', decal=img))
cap = turned('cap', [(0.0, 0.0935), (0.0152, 0.0935), (0.0158, 0.0955), (0.0150, 0.1002), (0.0, 0.1004)], 21)
displace(cap, lambda g, n: -0.0007 * smooth(0.5, 0.2, np.abs(n[:, 0])) * smooth(0.3, 0.7, np.sin(np.arctan2(g[:, 2], g[:, 1]) * 10.5) ** 2))
shade(cap, sharp=math.radians(40))
paint(cap, lambda g, n: hexmix(0x8a7a3a, 0xb0a050, smooth(0.0, 0.9, n[:, 0])), edge=0xd0c890)
give(cap, M_PAINT)
m = join([bt, cap], 'main')
budget(m)
ground([m])
finish([m], 384, 160, 'beer', angle=70)
