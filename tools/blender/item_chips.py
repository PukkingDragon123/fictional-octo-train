"""The chips (item 'chips'): a pillow bag of crisps lying flat, puffed with air. Printed foil: a red field with a
yellow sunburst and a heap of golden chips, a blue band; crimped heat seals at both ends showing the silver inside,
crinkles catching the light. Item frame: flat on the floor, the seals at -x and +x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
LX, LZ, TH = 0.125, 0.09, 0.03
rows = []
NU, NV = 44, 34
for i in range(NU):
    u = i / (NU - 1) * 2 - 1
    row = []
    for j in range(NV):
        a = j / NV * 2 * math.pi
        v = math.cos(a); w = math.sin(a)
        puff = (1 - abs(u) ** 6) * (1 - abs(v) ** 8)
        y = w * TH * puff ** 0.6
        row.append((u * LX, y, v * LZ * (1 - 0.06 * abs(u) ** 2)))
    rows.append(row)
bag = grid_mesh('bag', rows, close_u=True, cap=False)
def crinkle(g, n):
    k = nz(g, 140, 220, 2) * 0.0016 + nz(g * [1, 1, 3], 400, 221) * 0.0006
    return k * smooth(0.0, 0.3, np.abs(n[:, 1]) + 0.1)
displace(bag, crinkle)
# the seals: flat crimped strips at the ends
seals = []
for s_ in (1, -1):
    sl = box('seal', (s_ * (LX + 0.006), 0.0, 0.0), (0.014, 0.0012, LZ * 1.9), bevel=0.0004, segs=1)
    dense(sl, 0.004)
    displace(sl, lambda g, n: 0.0008 * np.sign(np.sin(g[:, 0] * 2 * math.pi / 0.0022)) * smooth(0.3, 0.7, np.abs(n[:, 1])))
    seals.append(sl)
seal = join(seals, 'seals')
xform(bag, T(0, TH, 0)); xform(seal, T(0, TH, 0))
shade(bag)
paint(bag, lambda g, n: hexmix(0xa81c14, 0xc02a1e, smooth(-0.5, 0.5, nz(g, 200, 222))), edge=0xe0e4e6)
art = canvas(256, 384, 0xb01e16)
shape(art, lambda u, v: ((np.abs(np.arctan2(v - 0.55, u - 0.5) * 8 % (2 * np.pi) - np.pi) < 0.9) & (((u - 0.5) ** 2 + (v - 0.55) ** 2) < 0.16)).astype(float), 0xe8b020)
shape(art, lambda u, v: ((((u - 0.5) / 0.3) ** 2 + ((v - 0.62) / 0.16) ** 2) < 1).astype(float), 0xd89a2a)
for (cu, cv) in ((0.4, 0.58), (0.55, 0.6), (0.48, 0.66), (0.62, 0.66), (0.36, 0.67)):
    shape(art, lambda u, v, cu=cu, cv=cv: ((((u - cu) / 0.07) ** 2 + ((v - cv) / 0.045) ** 2) < 1).astype(float), 0xf0c44a)
rect(art, 0.0, 0.12, 1.0, 0.26, 0x1a3a8a)
rect(art, 0.15, 0.16, 0.85, 0.22, 0xf0e8d0)
grunge(art, 0.08, 3)
img = decal_image('chips_art', art)
decal_uv_fn(bag, lambda p, n: ((p[0] + LX) / (2 * LX), (p[2] + LZ) / (2 * LZ)) if n[1] > 0.3 else None)
give(bag, material('chips_foil', grain=(600, 0.06), ao=(0.006, 0.5), wear=(0.52, 0.58, 0.3), surf='plastic', decal=img))
shade(seal, sharp=math.radians(30))
paint(seal, lambda g, n: hexmix(0x9a1a12, 0xb02418, 0.5 + 0.3 * nz(g, 600, 223)), edge=0xd8dcde)
give(seal, M_PLASTIC)
m = join([bag, seal], 'main')
budget(m)
ground([m])
finish([m], 384, 192, 'chips', angle=70)
