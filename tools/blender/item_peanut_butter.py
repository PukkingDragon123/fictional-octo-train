"""The peanut butter (item 'peanut_butter'): a squat plastic jar standing on the floor. Clear PET showing the
tan butter, a smear up the inside; a wrap label in cream and brown with a big peanut and a red ribbon; a ribbed red
screw lid. Item frame: standing upright, centred."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
prof = [(0.0, 0.0), (0.036, 0.0), (0.0405, 0.004), (0.0412, 0.01), (0.0412, 0.088), (0.038, 0.096), (0.034, 0.1), (0.0, 0.1)]
jar = lathe('jar', prof, 40)
dense(jar, 0.008)
shade(jar)
def jcol(g, n):
    c = hexmix(0x9a6a34, 0xb07c40, 0.5 + 0.4 * nz(g, 200, 250))
    smear = smooth(0.4, 0.8, nz(g, 90, 251)) * smooth(0.09, 0.096, g[:, 1]) * 0.6
    return c + (C(0xc8c0b0) - c) * smear[:, None]
paint(jar, jcol, edge=0xd8c8a8)
art = canvas(256, 512, 0xe8dcc0)
rect(art, 0.0, 0.0, 1.0, 0.1, 0x6a3a1a); rect(art, 0.0, 0.9, 1.0, 1.0, 0x6a3a1a)
for c0 in (0.25, 0.75):
    shape(art, lambda u, v, c0=c0: ((((u - c0) / 0.08) ** 2 + ((v - 0.4) / 0.16) ** 2 < 1) | (((u - c0) / 0.075) ** 2 + ((v - 0.66) / 0.14) ** 2 < 1)).astype(float), 0xc89048)
    shape(art, lambda u, v, c0=c0: (((((u - c0) / 0.08) ** 2 + ((v - 0.4) / 0.16) ** 2 < 1) | (((u - c0) / 0.075) ** 2 + ((v - 0.66) / 0.14) ** 2 < 1)) & (np.abs(np.sin((u - c0) * 120) * np.sin(v * 90)) > 0.85)).astype(float), 0xa0682e)
    rect(art, c0 - 0.18 + 0.1, 0.12, c0 + 0.18 - 0.1, 0.2, 0xb01e16)
grunge(art, 0.1, 6)
img = decal_image('pb_label', art)
decal_uv_fn(jar, lambda p, n: (((math.atan2(p[2], p[0]) / (2 * math.pi)) % 1.0, 1 - (p[1] - 0.014) / 0.068) if (0.014 < p[1] < 0.082 and abs(n[1]) < 0.6) else None))
give(jar, material('pb_jar', grain=(500, 0.05), ao=(0.006, 0.5), surf='plastic', decal=img))
lid = lathe('lid', [(0.0, 0.094), (0.0395, 0.094), (0.0418, 0.096), (0.0418, 0.112), (0.0402, 0.1145), (0.0, 0.1148)], 48)
displace(lid, lambda g, n: -0.0005 * smooth(0.5, 0.2, np.abs(n[:, 1])) * smooth(0.3, 0.7, np.sin(np.arctan2(g[:, 2], g[:, 0]) * 40) ** 2))
shade(lid, sharp=math.radians(40))
paint(lid, lambda g, n: hexmix(0xa01a14, 0xb82a1e, 0.5 + 0.4 * nz(g, 300, 252)), edge=0xd86a5a)
give(lid, M_PLASTIC)
m = join([jar, lid], 'main')
budget(m)
ground([m])
finish([m], 384, 160, 'peanut_butter', angle=70)
