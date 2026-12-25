"""
LIFE RING (src/content/furniture/b_pool.ts, 'float_ring'): a foam life buoy lying flat, furniture frame, one mesh.

Moulded foam ring in four red and four white quarters, the seams of the mould round its inner and outer equator, the
skin cracked and flaking where it has dried out; a grab line of braided rope looping round it through four webbing
straps; faded, chalky, green-grey pool scum dried in a tide line round its underside, as if it had floated a long time
in water that is not there any more.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)
M_FOAM = material('fr_foam', grain=(260, 0.08), ao=(0.012, 0.55), cav=0.08, surf='plastic', gloss=0.2)
M_ROPE = material('fr_rope', grain=(600, 0.12), ao=(0.006, 0.7), surf='cloth')
R, r = 0.255, 0.075
ring = torus('ring', R, r, 72, 24, c=(0, r, 0), fn=lambda u, v: (0.0, 0.004 * math.cos(v * math.pi * 4) * 0 + 0.0012 * (abs(math.cos(v * math.pi * 2)) > 0.97)))
def rdisp(g, n):
    # flaking: shallow pits in the skin, the mould seam a fine ridge round the equator
    f1, f2 = cells(g, 90, 1)
    d = -smooth(0.06, 0.0, f2 - f1) * 0.0006 - smooth(0.25, 0.0, f1) * smooth(0.4, 0.8, nz(g, 20, 2)) * 0.0012
    d += smooth(0.004, 0.0, np.abs(g[:, 1] - r)) * 0.0008
    return d
displace(ring, rdisp)
shade(ring)
def rcol(g, n):
    a = np.arctan2(g[:, 2], g[:, 0]) + 0.4
    red = (np.floor((a + math.pi) / (math.pi / 4)) % 2) == 0
    c = np.where(red[:, None], hexmix(0xc8281e, 0xe04030, smooth(-0.5, 0.5, nz(g, 40, 3, 2))), hexmix(0xe8e4dc, 0xf8f6f0, smooth(-0.5, 0.5, nz(g, 60, 4))))
    c = c + (C(0xf0d8c8) - c) * (smooth(0.0, 1.0, n[:, 1]) * 0.25 * red)[:, None]                 # chalky, sun-faded top
    f1, f2 = cells(g, 90, 1)
    c = c * (1 - 0.25 * smooth(0.05, 0.0, f2 - f1) * smooth(0.4, 0.8, nz(g, 20, 2)))[:, None]    # cracked skin
    tide = smooth(0.03, 0.012, g[:, 1]) * smooth(0.3, 0.7, nz(g, 30, 5, 2) * 0.5 + 0.5 + 0.2)
    c = c + (hexmix(0x5a6a50, 0x8a9478, smooth(-0.5, 0.5, nz(g, 200, 6))) - c) * (tide * 0.75)[:, None]
    line = smooth(0.004, 0.0, np.abs(g[:, 1] - 0.034 - 0.004 * nz(g, 10, 7)))
    c = c + (C(0x3a4030) - c) * (line * 0.5)[:, None]
    return c
paint(ring, rcol)
give(ring, M_FOAM)
# the grab line: braided, looping between four straps, sagging onto the floor between them
P = []
for k in range(4):
    a0 = k * math.pi / 2 + math.pi / 4
    pts = []
    for t in np.linspace(0, 1, 18):
        a = a0 + t * math.pi / 2
        sag = math.sin(t * math.pi)
        rr = R + r + 0.006 + 0.028 * sag
        pts.append((math.cos(a) * rr, r * 1.0 - (r - 0.012) * sag, math.sin(a) * rr))
    P.append(skin_tube(f'rope{k}', pts, [0.0095] * 4, 1, n=40))
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    st = torus(f'strap{k}', r + 0.006, 0.008, 24, 4, c=(0, 0, 0), fn=lambda u, v: (0.0, 0.0))
    xform(st, M(T(math.cos(a) * R, r, math.sin(a) * R), RY(-a), RX(math.pi / 2), S(1, 0.45, 1)))
    P.append(st)
rope = join(P, 'rope')
displace(rope, lambda g, n: np.sin(np.arctan2(g[:, 2], g[:, 0]) * 900 + g[:, 1] * 400) * 0.0009)
shade(rope)
paint(rope, lambda g, n: hexmix(0xb8b0a0, 0xe0d8c4, smooth(-0.5, 0.5, nz(g, 300, 8))) * (1 - 0.35 * (np.abs(np.sin(np.arctan2(g[:, 2], g[:, 0]) * 900 + g[:, 1] * 400)) > 0.8))[:, None] * (1 - 0.3 * smooth(0.03, 0.005, g[:, 1]))[:, None])
give(rope, M_ROPE)
main = join([ring, rope], 'main')
xform(main, RY(0.4))
main.data.name = 'main'
print('[float_ring] tris', tris(main))
finish_pixel([main], 'float_ring', tpm=36, poly=1200, spikes=0.9)
