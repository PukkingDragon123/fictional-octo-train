"""The disinfectant (item 'disinfectant'): a bottle of povidone-iodine standing on the floor. Dark brown PET with the
iodine glinting red-brown at the shoulder, a white label with a broad orange-brown band and a pharmacy cross, a
white flip-top cap, a dried iodine drip down the side. Item frame: standing upright, centred."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
prof = [(0.0, 0.0), (0.024, 0.0), (0.0275, 0.003), (0.028, 0.008), (0.028, 0.092), (0.024, 0.104), (0.0135, 0.114), (0.0125, 0.12), (0.0, 0.12)]
bt = lathe('bottle', prof, 36)
dense(bt, 0.008)
shade(bt)
def bcol(g, n):
    c = hexmix(0x3a1408, 0x4e1c0c, 0.5 + 0.4 * nz(g, 300, 310))
    drip = (np.abs(np.arctan2(g[:, 2], g[:, 0]) - 0.6) < 0.08) & (g[:, 1] > 0.02)
    return np.where(drip[:, None], C(0x7a2a10) * np.ones_like(c), c)
paint(bt, bcol, edge=0x8a4a2a)
art = canvas(192, 384, 0xeeeae2)
rect(art, 0.0, 0.08, 1.0, 0.34, 0x9a4a14)
for c0 in (0.25, 0.75):
    shape(art, lambda u, v, c0=c0: (((np.abs(u - c0) < 0.03) & (np.abs(v - 0.21) < 0.1)) | ((np.abs(u - c0) < 0.075) & (np.abs(v - 0.21) < 0.04))).astype(float), 0xf4f0e8)
    rect(art, c0 - 0.17, 0.46, c0 + 0.17, 0.54, 0x3a1a0a)
    rect(art, c0 - 0.17, 0.62, c0 + 0.06, 0.66, 0x5a5a5a); rect(art, c0 - 0.17, 0.72, c0 + 0.1, 0.76, 0x5a5a5a)
grunge(art, 0.1, 10)
img = decal_image('dis_label', art)
decal_uv_fn(bt, lambda p, n: (((math.atan2(p[2], p[0]) / (2 * math.pi)) % 1.0, 1 - (p[1] - 0.016) / 0.066) if (0.016 < p[1] < 0.082 and abs(n[1]) < 0.6) else None))
give(bt, material('dis_btl', grain=(500, 0.05), ao=(0.006, 0.5), surf='plastic', decal=img))
cp = lathe('cap', [(0.0, 0.117), (0.0145, 0.117), (0.0145, 0.134), (0.012, 0.137), (0.0, 0.1375)], 32)
lidc = box('flip', (0.0, 0.1376, 0.004), (0.016, 0.0014, 0.012), bevel=0.0005, segs=1)
c2 = join([cp, lidc], 'cap')
dense(c2, 0.004)
shade(c2, sharp=math.radians(40))
paint(c2, lambda g, n: hexmix(0xe0ddd6, 0xeae6e0, 0.5), edge=0xffffff)
give(c2, M_PLASTIC)
m = join([bt, c2], 'main')
ground([m])
finish([m], 256, 128, 'disinfectant', angle=70)
