"""The engagement ring (item 'engagement_ring'): a white-gold solitaire lying on its side, a little chunky so it
reads at game zoom. A court band, a six-claw crown with a brilliant-cut stone: its table, crown and pavilion facets
alternating bright and dark so it sparkles. Item frame: lying flat, the stone toward +x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
band = loop_ring('band', 0, 0, 0.0098, 0.0098, 0.0016, 0.0024, n=48, m=12, y=0.0024, sq=2.4)
dense(band, 0.003)
shade(band)
paint(band, lambda g, n: hexmix(0x9aa0a6, 0xc8ced2, smooth(-0.2, 0.9, n[:, 1] ** 2 + 0.2 * nz(g, 900, 340))), edge=0xe8eef2)
give(band, M_CHROME)
# the crown: six claws standing up round the stone at the +x side
CX, CY = 0.0118, 0.0062
claws = []
for k in range(6):
    a = k / 6 * 2 * math.pi
    p0 = (CX + math.cos(a) * 0.0022, 0.0028, math.sin(a) * 0.0022)
    p1 = (CX + math.cos(a) * 0.0034, CY + 0.0016, math.sin(a) * 0.0034)
    claws.append(sweep('claw', [p0, ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 0.0004, (p0[2] + p1[2]) / 2), p1], lambda t: ellipse(0.00055, 0.00055, 6), n=6))
basket = loop_ring('basket', CX, 0, 0.0026, 0.0026, 0.0004, 0.0004, n=18, m=6, y=CY - 0.0012)
cr = join(claws + [basket], 'crown')
shade(cr)
paint(cr, lambda g, n: hexmix(0xa8aeb4, 0xd0d6da, 0.5 + 0.4 * n[:, 1]), edge=0xf0f4f6)
give(cr, M_CHROME)
# the stone: a brilliant: table, crown facets, girdle, pavilion to the culet (flat-shaded, 8-fold)
st = lathe('stone', [(0.0, CY - 0.0034), (0.0033, CY - 0.0002), (0.0034, CY + 0.0002), (0.0021, CY + 0.0013), (0.0, CY + 0.0013)], 16)
xform(st, T(CX, 0, 0))
shade(st, sharp=math.radians(10))
def scol(g, n):
    a = np.arctan2(g[:, 2], g[:, 0] - CX)
    k = (np.floor(a / (2 * math.pi / 16)) % 2)
    c = hexmix(0x8ab0d8, 0xf4faff, k * 0.8 + 0.2 * smooth(0.3, 0.9, n[:, 1]))
    return c
paint(st, scol, edge=0xffffff)
give(st, material('ring_gem', grain=(900, 0.02), ao=(0.002, 0.2), surf='glass'))
m = join([band, cr, st], 'main')
ground([m])
finish([m], 256, 96, 'engagement_ring', angle=70, spikes=0.0)
