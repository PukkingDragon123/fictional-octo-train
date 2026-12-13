"""The granola bar (item 'granola_bar'): a wrapped cereal bar lying flat. A green and gold printed wrapper drawn
tight over the bar's lumpy oats, crimped seals at both ends, a window of the bar printed on the front. Item frame:
flat on the floor, the seals at -x and +x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
LX, LZ, TH = 0.058, 0.018, 0.0075
bag = pillow('bag', LX, LZ, TH, nu=36, nv=24, ex=10, ez=4, crinkle=0.0, seed=270)
displace(bag, lambda g, n: 0.0006 * smooth(-0.2, 0.6, nz(g, 300, 271)) * smooth(0.3, 0.8, np.abs(n[:, 1])))
sl = seal_strips('seals', LX, LZ * 0.98, TH, w=0.01, pitch=0.0016)
shade(bag)
paint(bag, lambda g, n: hexmix(0x2a6a2a, 0x347a32, 0.5), edge=0xa8c870)
art = canvas(128, 384, 0x2e7030)
rect(art, 0.0, 0.0, 1.0, 0.12, 0xc8a040); rect(art, 0.0, 0.88, 1.0, 1.0, 0xc8a040)
shape(art, lambda u, v: ((((u - 0.62) / 0.26) ** 2 + ((v - 0.5) / 0.3) ** 2) < 1).astype(float), 0xb88a48)
shape(art, lambda u, v: (((((u - 0.62) / 0.26) ** 2 + ((v - 0.5) / 0.3) ** 2) < 1) & (np.sin(u * 300) * np.sin(v * 140) > 0.5)).astype(float), 0xe0c070)
rect(art, 0.06, 0.32, 0.3, 0.42, 0xf0e8c8); rect(art, 0.06, 0.52, 0.24, 0.6, 0xf0e8c8)
grunge(art, 0.08, 8)
img = decal_image('gb_art', art)
decal_uv_fn(bag, lambda p, n: ((p[0] + LX) / (2 * LX), (p[2] + LZ) / (2 * LZ)) if n[1] > 0.3 else None)
give(bag, material('gb_wrap', grain=(600, 0.05), ao=(0.004, 0.5), surf='plastic', decal=img))
shade(sl, sharp=math.radians(30))
paint(sl, lambda g, n: hexmix(0x266026, 0x2e6e2c, 0.5), edge=0xc8d090)
give(sl, M_PLASTIC)
m = join([bag, sl], 'main')
budget(m)
ground([m])
finish([m], 256, 128, 'granola_bar', angle=70)
