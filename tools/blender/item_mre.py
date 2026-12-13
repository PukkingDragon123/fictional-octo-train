"""The MRE (item 'mre'): a ration pouch lying flat. Thick tan laminate puffed by the meal inside, heat seals at both
ends with a tear notch, stencilled dark brown blocks and a ration crest, scuffed pale on the ridges, a grease mark.
Item frame: flat on the floor, the seals at -x and +x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
LX, LZ, TH = 0.12, 0.068, 0.02
bag = pillow('bag', LX, LZ, TH, ex=8, ez=10, crinkle=0.0009, seed=260)
sl = seal_strips('seals', LX, LZ * 0.98, TH, w=0.016, pitch=0.0018)
shade(bag)
paint(bag, lambda g, n: hexmix(0x8a7448, 0x9a8456, 0.5 + 0.4 * nz(g, 150, 262)), edge=0xc8b48a)
art = canvas(192, 320, 0x927c50)
rect(art, 0.08, 0.14, 0.92, 0.26, 0x3a2c18)
rect(art, 0.08, 0.32, 0.6, 0.38, 0x3a2c18); rect(art, 0.08, 0.44, 0.7, 0.5, 0x3a2c18)
shape(art, lambda u, v: ((((u - 0.8) / 0.09) ** 2 + ((v - 0.46) / 0.15) ** 2) < 1).astype(float), 0x3a2c18)
shape(art, lambda u, v: ((((u - 0.8) / 0.065) ** 2 + ((v - 0.46) / 0.11) ** 2) < 1).astype(float), 0x927c50)
rect(art, 0.08, 0.7, 0.92, 0.72, 0x3a2c18); rect(art, 0.08, 0.78, 0.5, 0.84, 0x3a2c18)
shape(art, lambda u, v: ((((u - 0.3) / 0.16) ** 2 + ((v - 0.6) / 0.1) ** 2) < 1).astype(float) * 0.35, 0x5a4a2a)
grunge(art, 0.14, 7)
img = decal_image('mre_art', art)
decal_uv_fn(bag, lambda p, n: ((p[0] + LX) / (2 * LX), (p[2] + LZ) / (2 * LZ)) if n[1] > 0.3 else None)
give(bag, material('mre_lam', grain=(500, 0.08), ao=(0.006, 0.5), wear=(0.52, 0.58, 0.4), surf='plastic', decal=img))
shade(sl, sharp=math.radians(30))
paint(sl, lambda g, n: hexmix(0x7e6a40, 0x8a7448, 0.5 + 0.3 * nz(g, 500, 263)), edge=0xb8a47a)
give(sl, M_PLASTIC)
m = join([bag, sl], 'main')
budget(m)
ground([m])
finish([m], 384, 160, 'mre', angle=70)
