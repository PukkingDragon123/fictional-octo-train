"""The instant noodles (item 'instant_noodles'): a foam noodle cup standing on the floor. A tapered white cup with
a rolled rim, printed with a red band, a steaming bowl of noodles and a yellow star burst; a peel-back paper lid
with a foil underside showing at the lifted tab; grubby fingermarks. Item frame: standing upright, centred."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
prof = [(0.0, 0.0), (0.0305, 0.0), (0.0318, 0.002), (0.0322, 0.004), (0.0452, 0.094), (0.0468, 0.0955), (0.0478, 0.0975), (0.0466, 0.0992), (0.0, 0.0992)]
cup = lathe('cup', prof, 40)
dense(cup, 0.008)
shade(cup)
paint(cup, lambda g, n: hexmix(0xd8d4cc, 0xe4e0d8, 0.5 + 0.4 * nz(g, 300, 230)), edge=0xf0ece4)
art = canvas(256, 512, 0xe0dcd4)
rect(art, 0.0, 0.0, 1.0, 0.2, 0xb01e16)
rect(art, 0.0, 0.2, 1.0, 0.23, 0xe8b020)
for k in range(2):
    c0 = 0.25 + k * 0.5
    shape(art, lambda u, v, c0=c0: ((((u - c0) / 0.13) ** 2 + ((v - 0.62) / 0.2) ** 2 < 1) & (v > 0.6)).astype(float), 0xe8e4dc)
    shape(art, lambda u, v, c0=c0: ((((u - c0) / 0.13) ** 2 + ((v - 0.62) / 0.2) ** 2 < 1) & (v > 0.6) & (v < 0.66)).astype(float), 0x1a1a1a)
    shape(art, lambda u, v, c0=c0: ((((u - c0) / 0.11) ** 2 + ((v - 0.6) / 0.06) ** 2 < 1)).astype(float), 0xe0b048)
    shape(art, lambda u, v, c0=c0: ((np.abs(np.sin((u - c0) * 80 + v * 20)) > 0.8) & (((u - c0) / 0.1) ** 2 + ((v - 0.6) / 0.05) ** 2 < 1)).astype(float), 0xb07a28)
    shape(art, lambda u, v, c0=c0: ((np.abs(u - c0 - 0.03 * np.sin(v * 40)) < 0.006) & (v > 0.3) & (v < 0.5)).astype(float) * 0.5, 0x9a9690)
    shape(art, lambda u, v, c0=c0: ((((u - c0 - 0.2) / 0.05) ** 2 + ((v - 0.35) / 0.08) ** 2) < 1).astype(float), 0xe8b020)
grunge(art, 0.1, 4)
img = decal_image('noodle_art', art)
decal_uv_fn(cup, lambda p, n: (((math.atan2(p[2], p[0]) / (2 * math.pi)) % 1.0, 1 - (p[1] - 0.004) / 0.088) if (0.004 < p[1] < 0.092 and abs(n[1]) < 0.6) else None))
give(cup, material('noodle_cup', grain=(500, 0.06), ao=(0.006, 0.5), surf='paper', decal=img))
lid = lathe('lid', [(0.0, 0.0992), (0.0472, 0.0992), (0.0472, 0.1002), (0.0, 0.1004)], 40)
g = get_co(lid)
lift = smooth(0.02, 0.046, g[:, 0]) * (g[:, 2] > -0.01)
g[:, 1] += lift * (g[:, 0] - 0.02) * 0.35
set_co(lid, g); recalc(lid)
tab = box('tab', (0.052, 0.1012, 0.0), (0.012, 0.0005, 0.014), bevel=0.0002, segs=1)
xform(tab, M(T(0.052, 0.1012, 0), RZ(0.35), T(-0.052, -0.1012, 0)))
ld = join([lid, tab], 'lid')
shade(ld)
def lcol(g, n):
    c = hexmix(0xe8e2d4, 0xf0eadc, 0.5 + 0.3 * nz(g, 400, 231))
    c = np.where((n[:, 1] < 0)[:, None], hexmix(0x9aa2a8, 0xc0c8cc, 0.5), c)
    red = (np.hypot(g[:, 0], g[:, 2]) < 0.03) & (np.hypot(g[:, 0], g[:, 2]) > 0.022)
    return np.where(red[:, None], hexmix(0xb01e16, 0xc02a1e, 0.5), c)
paint(ld, lcol, edge=0xf0f0f0)
give(ld, material('noodle_lid', grain=(600, 0.05), ao=(0.004, 0.5), surf='paper'))
m = join([cup, ld], 'main')
budget(m)
xform(m, T(0, 0, 0))
ground([m])
finish([m], 384, 160, 'instant_noodles', angle=70)
