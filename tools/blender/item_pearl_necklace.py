"""The pearl necklace (item 'pearl_necklace'): one strand of graduated pearls lying in a loose oval, knotted
between each pearl, a gold box clasp; each pearl's lustre a cool white with a pink and green sheen. Item frame:
lying flat, centred."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
N = 44
pearls = []
for k in range(N):
    t = k / N
    a = t * 2 * math.pi * 0.96 + 0.15
    r = 0.0026 + 0.0016 * math.sin(t * math.pi)
    x = math.cos(a) * 0.045 + 0.004 * math.sin(a * 3)
    z = math.sin(a) * 0.032
    pearls.append(ellipsoid('pearl', (x, r, z), (r, r, r), n=4))
pr = join(pearls, 'pearls')
shade(pr)
def pcol(g, n):
    c = hexmix(0xd8d4cc, 0xf0ece6, smooth(0.0, 0.9, n[:, 1]))
    sheen = 0.5 + 0.5 * np.sin(n[:, 0] * 4 + n[:, 2] * 3)
    return c + (hexmix(0xe4c8c8, 0xc8dcd0, sheen) - c) * 0.35
paint(pr, pcol, edge=0xffffff)
give(pr, material('pearl', grain=(900, 0.02), ao=(0.002, 0.4), surf='ceramic'))
clasp = box('clasp', (math.cos(0.075) * 0.045 + 0.0, 0.0028, math.sin(0.075) * 0.032), (0.009, 0.0045, 0.006), bevel=0.0012, segs=2)
dense(clasp, 0.002)
paint(clasp, lambda g, n: hexmix(0xa87a2a, 0xd8a848, 0.5 + 0.4 * n[:, 1]), edge=0xf8e090)
give(clasp, M_BRASS)
m = join([pr, clasp], 'main')
budget(m)
ground([m])
finish([m], 256, 128, 'pearl_necklace', angle=70, spikes=0.0)
