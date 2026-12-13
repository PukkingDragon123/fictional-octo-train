"""A pill bottle, standing: a chunky moulded bottle (its colour and the cap's per item), a white wrap label with a
bold coloured band and a pharmacy cross, a ribbed child-proof cap with its arrow, a few pills showing through the
shoulder. Shared by the item_<pills>.py scripts."""
from ikit import *

def build(key, body, cap, band, mark, glow=False):
    reset(24)
    imats(globals())
    prof = [(0.0, 0.0), (0.0185, 0.0), (0.0212, 0.0025), (0.0215, 0.006), (0.0215, 0.058), (0.0192, 0.062), (0.0175, 0.0635), (0.0175, 0.068), (0.0, 0.068)]
    bt = lathe('bottle', prof, 36)
    dense(bt, 0.008)
    shade(bt)
    paint(bt, lambda g, n: hexmix(body, body, 0.5) * (0.9 + 0.1 * nz(g, 300, 280)[:, None]), edge=body)
    art = canvas(192, 384, 0xeeeae2)
    rect(art, 0.0, 0.0, 1.0, 0.3, band)
    for c0 in (0.25, 0.75):
        shape(art, lambda u, v, c0=c0: (((np.abs(u - c0) < 0.035) & (np.abs(v - 0.15) < 0.11)) | ((np.abs(u - c0) < 0.08) & (np.abs(v - 0.15) < 0.045))).astype(float), 0xf4f0e8)
        rect(art, c0 - 0.16, 0.42, c0 + 0.16, 0.5, mark)
        rect(art, c0 - 0.16, 0.58, c0 + 0.08, 0.63, 0x4a4a4a)
        rect(art, c0 - 0.16, 0.7, c0 + 0.12, 0.75, 0x4a4a4a)
    rect(art, 0.0, 0.9, 1.0, 1.0, band)
    grunge(art, 0.08, 9)
    img = decal_image(key + '_label', art)
    decal_uv_fn(bt, lambda p, n: (((math.atan2(p[2], p[0]) / (2 * math.pi)) % 1.0, 1 - (p[1] - 0.009) / 0.045) if (0.009 < p[1] < 0.054 and abs(n[1]) < 0.6) else None))
    give(bt, material(key + '_btl', grain=(500, 0.05), ao=(0.006, 0.5), surf='glow' if glow else 'plastic', decal=img))
    cp = lathe('cap', [(0.0, 0.062), (0.0222, 0.062), (0.0232, 0.064), (0.0232, 0.078), (0.0218, 0.0805), (0.0, 0.081)], 40)
    dense(cp, 0.004)
    displace(cp, lambda g, n: -0.0006 * smooth(0.5, 0.2, np.abs(n[:, 1])) * smooth(0.3, 0.7, np.sin(np.arctan2(g[:, 2], g[:, 0]) * 20) ** 2))
    shade(cp, sharp=math.radians(40))
    def ccol(g, n):
        c = hexmix(cap, cap, 0.5) * (0.92 + 0.08 * nz(g, 400, 281)[:, None])
        arrow = (n[:, 1] > 0.8) & (np.abs(g[:, 2]) < 0.003) & (g[:, 0] > 0.002) & (g[:, 0] < 0.016)
        return np.where(arrow[:, None], C(0x3a3a3a) * np.ones_like(c), c)
    paint(cp, ccol, edge=cap)
    give(cp, M_PLASTIC)
    m = join([bt, cp], 'main')
    ground([m])
    finish([m], 256, 128, key, angle=70)
