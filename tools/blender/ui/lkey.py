"""
THE LIT KEY (round 50): the one button of the unit's devices, in the manner of the skill tree's sockets: a steel bezel with a
brass lip round a deep well of black glass. The picture and the light behind it are drawn into the well by the game
(src/ui/kit/deviceKey.ts). Millimetres, the middle of its face at 0; the well is 14.4 across, its floor at 0.4.
  python lkey.py -- --out ... makes public/models/ui/lkey.glb; watch.py and map.py put copies in their trays for the shadows
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from platekit import *
WELL = 14.4
def key():
    K = KIT; o = [pl(chamfer(18.2, 18.2, 2.8), -7, 1.0, K.bake, 1.0), num(slab('fl', rect(WELL + 0.6, WELL + 0.6), -0.4, 0.4, K.void))]
    o += [frame(18.0, 18.0, 2.8, 1.3, 0, 0, 0.2, 3.4, K.steel, 0.6), frame(WELL + 1.7, WELL + 1.7, 2.0, 1.05, 0, 0, 0.2, 3.9, K.brass, 0.5)]
    return [q for q in o if q is not None]
if __name__ == '__main__':
    from lit import relit
    reset(12); studio(8); k = key(); g = [pl(chamfer(40, 40, 3), -9, 1.2, KIT.gun, 1, [(chamfer(20.6, 20.6, 3), -8)])]
    for o in g: o.visible_camera = False
    relit('lkey', [('key', k, (0, 0, 0))], e=0.24, k=float(os.environ.get('PXK', 5)), width=128, lspp=96)
