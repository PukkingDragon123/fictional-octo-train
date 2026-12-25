"""
OIL DRUM (src/content/furniture/b_industrial.ts, 'barrel_oil'): a 55-gallon steel drum in the furniture frame (tile
centre at x = z = 0, floor at y = 0), one mesh 'main'.

Rolled chimes top and bottom, two rolling hoops, the lid sunk inside its chime with the two bung caps; a big dent
low on one side where the paint has cracked away. Faded blue enamel worn to bare grey steel on every edge, rust
bleeding out of the chimes and the dent, drips and scratches, a pale hazard diamond, and from round the big bung a
black tarry residue has welled up and run down the side in thick stripes.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)

M_PAINT = material('bo_paint', grain=(300, 0.08), ao=(0.02, 0.6), wear=(0.5, 0.56, 0.75), cav=0.12, surf='paint')
M_STEEL = material('bo_steel', grain=(400, 0.1), ao=(0.006, 0.5), wear=(0.5, 0.56, 0.6), surf='steel')
M_TAR = material('bo_tar', grain=(200, 0.04), ao=(0.006, 0.3), fleck=(200, 0.72, 0.6, 0x8a8a90), surf='liquid', gloss=0.6)

R = 0.285
def chime(y0, up):
    s = 1 if up else -1
    return [(R + 0.002, y0 - s * 0.012), (R + 0.009, y0 - s * 0.007), (R + 0.012, y0), (R + 0.009, y0 + s * 0.007), (R + 0.002, y0 + s * 0.01)]
def hoop(y):
    return [(R, y - 0.016), (R + 0.006, y - 0.009), (R + 0.009, y), (R + 0.006, y + 0.009), (R, y + 0.016)]
prof = [(0.0, 0.014), (R - 0.02, 0.014), (R - 0.012, 0.006), (R - 0.004, 0.0)] + chime(0.012, True) \
     + [(R, 0.04)] + hoop(0.3) + hoop(0.59) + [(R, 0.85)] + chime(0.872, False)[::-1] \
     + [(R - 0.004, 0.884), (R - 0.012, 0.878), (R - 0.02, 0.866), (0.0, 0.866)]
# rings every 2 cm up the wall and across the lid, so the paint (per vertex, baked) has the detail to hold
def dense(pr, step=0.02):
    out = [pr[0]]
    for a_, b_ in zip(pr, pr[1:]):
        L = math.hypot(b_[0] - a_[0], b_[1] - a_[1]); k = max(1, int(L / step))
        out += [(a_[0] + (b_[0] - a_[0]) * j / k, a_[1] + (b_[1] - a_[1]) * j / k) for j in range(1, k + 1)]
    return out
drum = lathe('drum', dense(prof, 0.026), 56)
# the dent: pushed in low on the -x +z side, creased at its rim
DENT = np.array([-0.2, 0.2, 0.2]); DENT[[0, 2]] *= R / np.hypot(0.2, 0.2)
def dent(g):
    d = np.linalg.norm((g - DENT) / [1, 1.3, 1], axis=1)
    k = smooth(0.13, 0.0, d) * 0.03
    rr = np.hypot(g[:, 0], g[:, 2]); f = np.where(rr > 0.2, 1 - k / np.maximum(rr, 1e-3), 1)
    return np.stack([g[:, 0] * f, g[:, 1], g[:, 2] * f], 1)
warp(drum, dent)
displace(drum, lambda g, n: nz(g, 18, 3, 2) * 0.0012 * smooth(0.2, 0.28, np.hypot(g[:, 0], g[:, 2])))
shade(drum, 0.7)

def drum_col(g, n):
    rr = np.hypot(g[:, 0], g[:, 2]); side = smooth(0.25, 0.28, rr) * (np.abs(n[:, 1]) < 0.7)
    c = hexmix(0x2e5a8a, 0x3e6e9c, smooth(-0.5, 0.5, nz(g, 8, 1, 2)))                              # faded blue enamel
    c = c + (C(0x6a8aa8) - c) * (smooth(0.0, 1.0, g[:, 1] / 0.9) * 0.1)[:, None]                   # sun-faded up top
    # the hazard diamond: a pale square on its point, front face
    a = np.arctan2(g[:, 0], g[:, 2])
    u, v = a * R, g[:, 1] - 0.45
    dia = (np.abs(u) + np.abs(v) < 0.11) * side
    c = np.where((dia > 0)[:, None], hexmix(0xd8d0b8, 0xe8e0c8, smooth(-0.5, 0.5, nz(g, 60, 2))), c)
    c = np.where(((np.abs(np.abs(u) + np.abs(v) - 0.09) < 0.012) * side > 0)[:, None], C(0x2a2a2a, len(g)), c)
    # rust bleeding from the chimes, the hoops and the dent; scratches
    rim = smooth(0.11, 0.0, np.minimum(np.abs(g[:, 1] - 0.012), np.abs(g[:, 1] - 0.872)))
    hp = smooth(0.05, 0.0, np.minimum(np.abs(g[:, 1] - 0.3), np.abs(g[:, 1] - 0.59)))
    dd = smooth(0.15, 0.05, np.linalg.norm((g - DENT) / [1, 1.3, 1], axis=1))
    rust = np.clip(rim * smooth(-0.3, 0.4, nz(g, 30, 3, 2)) + hp * smooth(0.1, 0.6, nz(g, 40, 4)) * 0.7 + dd * smooth(-0.4, 0.3, nz(g, 50, 5)), 0, 1)
    drip = smooth(0.85, 0.97, np.abs(np.sin(a * 23 + nz(g, 4, 6) * 2))) * smooth(0.9, 0.6, g[:, 1]) * smooth(0.3, 0.5, nz(g * [1, 0.2, 1], 12, 7))
    rust = np.maximum(rust * (0.35 + 0.65 * side), drip * 0.8 * side)
    c = c + (hexmix(0x9a4618, 0xd0702a, smooth(-0.5, 0.5, nz(g, 90, 8))) - c) * (np.clip(rust * 1.3, 0, 1))[:, None]
    scr = smooth(0.92, 0.99, np.abs(np.sin(g[:, 1] * 160 + a * 4 + nz(g, 10, 9) * 3))) * smooth(0.4, 0.7, nz(g, 6, 10)) * side
    c = c + (C(0x8a9298) - c) * (scr * 0.6)[:, None]
    # the tar welling out of the big bung and running down the side in stripes
    tar = smooth(0.06, 0.0, np.hypot(g[:, 0] - 0.16, g[:, 2] + 0.1)) * smooth(0.8, 0.86, g[:, 1])
    run = smooth(0.18, 0.06, np.abs(np.arctan2(g[:, 0], -g[:, 2]) - 1.0 + nz(g * [1, 0.1, 1], 20, 11) * 0.2)) * smooth(0.25, 0.8, g[:, 1]) * side
    run *= smooth(0.0, 0.3, np.sin(a * 9 + 1) + 0.3)
    c = c + (C(0x14120e) - c) * np.clip(tar + run, 0, 0.95)[:, None]
    top = smooth(0.6, 0.9, n[:, 1]) * smooth(0.275, 0.25, rr)
    lid = hexmix(0x34587c, 0x4a6c90, smooth(-0.5, 0.5, nz(g, 20, 12))) * (1 - 0.12 * smooth(0.9, 1.0, np.abs(np.sin(rr * 90))))[:, None]
    lid = lid + (C(0x8a4a22) - lid) * (smooth(0.35, 0.65, nz(g, 25, 14, 2)) * 0.6)[:, None]
    lid = lid + (C(0x14120e) - lid) * (smooth(0.09, 0.03, np.hypot(g[:, 0] - 0.16, g[:, 2] + 0.1)) * 0.9)[:, None]
    c = c + (lid - c) * top[:, None]
    return c
paint(drum, drum_col, edge=lambda g, n: hexmix(0x8a9298, 0x6a6a68, smooth(-0.5, 0.5, nz(g, 60, 13))))
give(drum, M_PAINT)

# the bung caps on the lid, the big one crusted with tar
parts = [drum]
for (x, z, r, h) in ((0.16, -0.1, 0.034, 0.012), (-0.17, 0.08, 0.018, 0.01)):
    b = lathe('bung', [(0, 0.866), (r, 0.866), (r, 0.866 + h * 0.7), (r * 0.85, 0.866 + h), (0, 0.866 + h)], 20)
    xform(b, T(x, 0, z))
    ring = cyl('bring', (x, 0.868, z), r * 1.35, 0.006, 20)
    bb = join([b, ring], 'bung')
    shade(bb, 0.7)
    paint(bb, lambda g, n, x=x: hexmix(0x5a6268, 0x8a9298, smooth(-0.5, 0.5, nz(g, 200, 20))) * (1 - 0.7 * (x > 0) * smooth(0.6, 0.2, nz(g, 300, 21)))[:, None], edge=0xb0b8bc)
    give(bb, M_STEEL)
    parts.append(bb)
# a thick lip of tar round the big bung
tl = blob('tarlip', lambda X, Y, Z: (0.16 + X * 0.05, 0.868 + np.maximum(Y, 0) * 0.006, -0.1 + Z * 0.045), 10)
displace(tl, lambda g, n: nz(g, 120, 30) * 0.002)
shade(tl)
paint(tl, lambda g, n: hexmix(0x0e0c0a, 0x2a2620, smooth(0.5, 1.0, n[:, 1])))
give(tl, M_TAR)
parts.append(tl)

main = join(parts, 'main')
main.data.name = 'main'
print('[barrel_oil] tris', tris(main))
finish_pixel([main], 'barrel_oil', tpm=36, poly=1400, spikes=0.75)
