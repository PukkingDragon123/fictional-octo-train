"""The adrenaline (item 'adrenaline'): an auto-injector lying on its side, chunky so it reads. A yellow pen body with
a clear viewing window over the amber dose, a black grip band, the blue safety cap at the back, the orange needle
end; a printed arrow band. Item frame: along x, the blue cap at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
prof = [(0.0, -0.075), (0.0085, -0.075), (0.0105, -0.072), (0.0105, -0.05), (0.0112, -0.048), (0.0112, 0.05), (0.0105, 0.054), (0.0105, 0.07), (0.0088, 0.074), (0.0, 0.0745)]
pen = turned('pen', prof, 28)
dense(pen, 0.004)
shade(pen)
def pcol(g, n):
    x = g[:, 0]
    c = hexmix(0xe0b018, 0xecc024, 0.5 + 0.3 * nz(g, 300, 330))
    c = np.where((x < -0.049)[:, None], hexmix(0x2a5ab8, 0x3a6ac8, 0.5) * np.ones_like(c), c)
    c = np.where((x > 0.053)[:, None], hexmix(0xe0601a, 0xf07024, 0.5) * np.ones_like(c), c)
    grip = (x > -0.035) & (x < -0.012)
    c = np.where(grip[:, None], C(0x1a1a1c) * np.ones_like(c), c)
    win = (x > 0.012) & (x < 0.04) & (g[:, 1] > 0.004)
    c = np.where(win[:, None], hexmix(0xa86a1a, 0xc88a2a, 0.5) * np.ones_like(c), c)
    arrow = (x > -0.006) & (x < 0.008) & (np.abs(g[:, 2] - (x - 0.001) * 0.0) < 0.0035) & (g[:, 1] > 0.006)
    return np.where(arrow[:, None], C(0x1a1a1c) * np.ones_like(c), c)
paint(pen, pcol, edge=0xf4e08a)
give(pen, M_PLASTIC)
m = pen
ground([m])
finish([m], 256, 128, 'adrenaline', angle=70)
