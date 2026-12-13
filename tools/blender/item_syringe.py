"""The syringe (item 'syringe'): a 10 ml disposable syringe lying on its side, a touch chunky so it reads. A clear
barrel with bold black graduations and a finger flange, the plunger rod with its black rubber stopper, the thumb
press; a needle on a green luer hub under an orange cap. Item frame: along x, the thumb press at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
brl = turned('barrel', [(0.0, -0.035), (0.0088, -0.035), (0.0088, 0.04), (0.006, 0.044), (0.003, 0.046), (0.003, 0.054), (0.0, 0.054)], 24)
dense(brl, 0.004)
shade(brl)
def bcol(g, n):
    c = hexmix(0xb8c8d0, 0xd0dce2, 0.5 + 0.3 * nz(g, 600, 300))
    x = g[:, 0]
    tick = (np.abs(((x + 0.03) / 0.0065) % 1.0 - 0.5) > 0.42) & (x > -0.03) & (x < 0.036) & (g[:, 1] > 0.002)
    c = np.where(tick[:, None], C(0x1a1a1a) * np.ones_like(c), c)
    stopper = (x > -0.012) & (x < -0.004)
    return np.where(stopper[:, None], C(0x161616) * np.ones_like(c), c)
paint(brl, bcol, edge=0xe8f0f4)
give(brl, M_GLASSI)
fl = box('flange', (-0.0355, 0, 0), (0.0025, 0.0045, 0.03), bevel=0.0012, segs=2)
rod = loft('rod', np.linspace(-0.07, -0.034, 4), lambda x: [(a * 0.006, b * 0.006) for a, b in [(1, 0.12), (0.12, 0.12), (0.12, 1), (-0.12, 1), (-0.12, 0.12), (-1, 0.12), (-1, -0.12), (-0.12, -0.12), (-0.12, -1), (0.12, -1), (0.12, -0.12), (1, -0.12)]])
press = cyl('press', (-0.0715, 0, 0), 0.0105, 0.0022, 24, axis='x', bevel=0.0006)
pl = join([fl, rod, press], 'plunger')
dense(pl, 0.005)
shade(pl, sharp=math.radians(40))
paint(pl, lambda g, n: hexmix(0xe4e8ea, 0xf0f2f2, 0.5), edge=0xffffff)
give(pl, M_PLASTIC)
hub = turned('hub', [(0.0, 0.052), (0.0045, 0.052), (0.0045, 0.06), (0.0025, 0.063), (0.0, 0.063)], 16)
paint(hub, lambda g, n: hexmix(0x2a9a3a, 0x34aa44, 0.5), edge=0x8ae08a)
give(hub, M_PLASTIC)
capn = turned('cap', [(0.0, 0.059), (0.0042, 0.059), (0.0036, 0.088), (0.0, 0.0895)], 16)
paint(capn, lambda g, n: hexmix(0xe06a14, 0xf07a20, 0.5), edge=0xffb070)
give(capn, M_PLASTIC)
m = join([brl, pl, hub, capn], 'main')
ground([m])
finish([m], 256, 128, 'syringe', angle=70)
