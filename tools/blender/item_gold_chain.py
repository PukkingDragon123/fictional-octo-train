"""The gold chain (item 'gold_chain'): a thick 9ct curb chain lying in a loose curl on the floor. Flattened
twisted links, each catching the light on its faces; a lobster clasp and a tag ring at the ends. Item frame: lying
flat, centred."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
path = []
for t in np.linspace(0, 1, 400):
    a = t * 3.6 * math.pi
    r = 0.012 + 0.03 * t
    path.append(np.array((math.cos(a) * r, 0.0018, math.sin(a) * r * 0.8)))
L = np.r_[0, np.cumsum([np.linalg.norm(path[i + 1] - path[i]) for i in range(len(path) - 1)])]
links = []
STEP = 0.0058
s = 0.0
while s < L[-1] - STEP:
    i = int(np.searchsorted(L, s)); j = int(np.searchsorted(L, s + STEP))
    p, q = path[i], path[min(j, len(path) - 1)]
    d = q - p; ang = math.atan2(d[2], d[0])
    lk = loop_ring('link', 0, 0, 0.0042, 0.0026, 0.00075, 0.0011, n=12, m=6, sq=2.6)
    tw = 0.35 if len(links) % 2 else -0.35
    xform(lk, M(T(*((p + q) / 2)), RY(-ang), RX(tw)))
    links.append(lk)
    s += STEP
clasp = sweep('clasp', [path[-1] + (0.0, 0, 0.0), path[-1] + (0.008, 0, 0.002), path[-1] + (0.012, 0, -0.002)], lambda t: ellipse(0.0022, 0.0016, 10), n=10)
ch = join(links + [clasp], 'chain')
shade(ch)
paint(ch, lambda g, n: hexmix(0x9a6a1a, 0xe0b048, smooth(-0.3, 0.9, n[:, 1] + 0.2 * nz(g, 900, 350))), edge=0xf8e090)
give(ch, M_BRASS)
m = ch
budget(m)
ground([m])
finish([m], 384, 128, 'gold_chain', angle=70, spikes=0.0)
