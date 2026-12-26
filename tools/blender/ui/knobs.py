"""
THE LOOSE CONTROLS (round 44): the UI's small objects (./iconset.py) as things to press, with no frame or well round them:
each stands by itself on a machine's case on a short sprung stem (src/ui/kit/knob.ts). 20 mm at the longest, its middle at
the origin, its back at z = 0; 'stem' is the collar and the rubber boot it goes down into.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(10)
import iconset as K
objs = []
def P(o): objs.append(o); return o
NAMES = ('heart', 'map', 'clipboard', 'letter', 'coin', 'lattice', 'switches', 'lamp', 'speaker', 'crt', 'keycap', 'reel', 'skull', 'play', 'plug', 'key', 'tag', 'gear')
EXTRA = {'camera': lambda: [K.sl(K.BONE, chamfer(40, 27, 3, 0, -2), -7, 5, 1.8), K.sl(K.RED, rect(39, 3.4, 0, -9), 4.4, 5.7, 0.3), K.sl(K.BLACK, chamfer(13, 7, 1.4, -9, 13.4), -4, 3.4, 1.0), K.sl(K.GLOWY, chamfer(10, 6, 1, 11.6, 7), 4.4, 6.2, 0.5), K.tn(K.BLACK, [(0, 4), (10.6, 4), (10.6, 9), (9.4, 11), (7.2, 11), (6.4, 7.4), (0, 7.4)], 28, T(-4, -2.6, 0)), K.tn(K.STEEL, [(9.4, 10.6), (11.2, 10), (11.2, 8), (9.4, 8)], 28, T(-4, -2.6, 0)), K.tn(K.BLUE, [(0, 7.2), (6.4, 7.2), (4.4, 9.2), (0, 9.8)], 22, T(-4, -2.6, 0)), K.tn(K.RED, [(0, 10), (3.4, 10), (3.4, 14.6), (0, 14.6)], 14, M(T(12.6, 0, -1), RX(-math.pi / 2)))]}
for nm in (*NAMES, *EXTRA):
    o = weld([q for q in (EXTRA.get(nm) or K.I[nm])() if q is not None], nm); g = get_co(o); lo, hi = g.min(0), g.max(0); s = 20 / max(hi[1] - lo[1], hi[0] - lo[0])
    g = (g - [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]) * [s, s, min(s, 9.5 / (hi[2] - lo[2]))]; set_co(o, g); P(o)
P(weld([K.tn(K.STEEL, [(0, -1), (6.4, -1), (6.4, 0.5), (5.4, 1.4), (4.2, 1.4), (0, 1.4)], 8), K.tn(K.BLACK, [(4.2, 1.2), (4.4, 2.0), (3.4, 2.5), (4.0, 3.2), (3.0, 3.8), (3.2, 4.6), (0, 4.6)], 20)], 'stem'))
finish_ui(objs, 'knobs', 1024, fam=20, levels=7, density={'stem': 0.8})
