"""The bandage (item 'bandage'): a roll of white cotton crepe bandage standing on end, the spiral of its layers and
the core hole on top, its loose tail unwinding in a curl and pinned with a steel clip; the woven texture, a blue
centre thread. Item frame: standing, the roll's axis up."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
R0, R1, H = 0.0065, 0.024, 0.05
roll = lathe('roll', [(R0, 0.0), (R1 - 0.001, 0.0), (R1, 0.0012), (R1, H - 0.0012), (R1 - 0.001, H), (R0, H), (R0, 0.0)], 56)
dense(roll, 0.006)
# the loose tail: unwinding off the roll in a loose curl, standing on its edge, its end pinned by the clip
path = []
for t in np.linspace(0, 1, 40):
    a = -0.2 + t * 4.2
    r = R1 + 0.0012 + t * 0.026
    path.append((math.cos(a) * r, math.sin(a) * r))
rows = [[(x, y, z) for y in np.linspace(0.0005, H - 0.0015, 8)] for (x, z) in path]
tail = grid_mesh('tail', rows)
solidify(tail, 0.0011)
bd = join([roll, tail], 'bandage')
shade(bd)
def bcol(g, n):
    c = hexmix(0xe4e0d6, 0xeeeae2, 0.5 + 0.3 * nz(g, 500, 320))
    top = np.abs(n[:, 1]) > 0.8
    r = np.hypot(g[:, 0], g[:, 2])
    spiral = top & (np.sin((r + np.arctan2(g[:, 2], g[:, 0]) * 0.0016 / (2 * math.pi)) * 2 * math.pi / 0.0016) > 0.3) & (r < R1)
    c = np.where(spiral[:, None], c * 0.78, c)
    hole = top & (r < R0 + 0.0012)
    c = np.where(hole[:, None], C(0x8a8478) * np.ones_like(c), c)
    thread = (np.abs(g[:, 1] - H / 2) < 0.0012) & ~top
    return np.where(thread[:, None], C(0x3a5ab0) * np.ones_like(c), c)
paint(bd, bcol, edge=0xf4f0e8)
give(bd, material('bd_crepe', grain=(600, 0.08), ao=(0.006, 0.55), surf='cloth', weave=(0.0024, 0.16)))
ex, ez = path[-1]
clip = box('clip', (ex, H / 2, ez), (0.012, 0.03, 0.004), bevel=0.0012, segs=1)
dense(clip, 0.003)
paint(clip, lambda g, n: hexmix(0x8a9298, 0xb0b8bc, 0.5), edge=0xe0e6ea)
give(clip, M_STEEL)
m = join([bd, clip], 'main')
budget(m)
ground([m])
finish([m], 256, 128, 'bandage', angle=70)
