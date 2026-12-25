"""
TRAFFIC CONE (src/content/furniture/b_outdoor.ts, 'traffic_cone'): a moulded PVC cone in the furniture frame, one
mesh 'main'.

A heavy square rubber base with chamfered corners, cast grip ribs and a raised collar; the cone flaring out of it,
rounded at the tip, two retroreflective collars (one torn half away), moulding seams up each side. Sun-faded orange,
grey with tyre scuffs and parking-lot grime low down, a black tyre smear across one face, the base caked with grit.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)
M_PVC = material('cn_pvc', grain=(300, 0.07), ao=(0.012, 0.6), wear=(0.5, 0.56, 0.4), cav=0.06, surf='plastic', gloss=0.35)
M_RUB = material('cn_rubber', grain=(500, 0.12), ao=(0.012, 0.7), wear=(0.5, 0.56, 0.5), cav=0.12, surf='rubber')
ROT = RY(0.3)
# the base: a chamfered square slab, its top bevelled, grip ribs on the top face, a collar round the cone
outline = []
for k in range(4):
    a0 = k * math.pi / 2 + math.pi / 4
    for s in (-1, 1):
        a = a0 + s * 0.17
        outline.append((math.cos(a) * 0.255, math.sin(a) * 0.255))
outline = outline[1:] + outline[:1]
base = extrude('base', outline, 0.034, None, 0.006, 2)
subdiv_edges(base, 3)
ribs = []
for k in range(4):
    for j in range(5):
        t = (j - 2) * 0.026
        r = box(f'rib{k}{j}', (0.15, 0.036, t), (0.07, 0.006, 0.008), None, 0.002, 1)
        xform(r, RY(k * math.pi / 2 + math.pi / 4)); ribs.append(r)
collar = lathe('collar', [(0.0, 0.03), (0.175, 0.03), (0.172, 0.046), (0.158, 0.056), (0.0, 0.056)], 40)
rb = join([base, collar] + ribs, 'rbase')
displace(rb, lambda g, n: nz(g, 120, 1) * 0.0006)
shade(rb, 0.7)
def rcol(g, n):
    c = hexmix(0x1c1c1e, 0x34343a, smooth(-0.5, 0.5, nz(g, 80, 2)))
    grit = smooth(0.4, 0.8, nz(g, 60, 3, 2) * 0.5 + 0.5 + smooth(0.03, 0.0, g[:, 1]) * 0.3)
    c = c + (hexmix(0x6a6258, 0x8a8070, smooth(-0.5, 0.5, nz(g, 300, 4))) - c) * (grit * 0.55)[:, None]
    return c
paint(rb, rcol, edge=0x5a5a5e)
give(rb, M_RUB)
# the cone: lathed, rounded tip, the reflective collars slightly proud, a seam ridge on two sides
H0, H1 = 0.05, 0.72
def cr(y): return 0.145 + (0.024 - 0.145) * (y - H0) / (H1 - 0.02 - H0)
prof = [(0.155, 0.046), (0.15, H0)] + [(cr(y), y) for y in np.linspace(H0 + 0.01, H1 - 0.03, 40)] + [(0.018, H1 - 0.01), (0.008, H1 - 0.002), (0.0, H1)]
cone = lathe('cone', prof, 48)
BANDS = ((0.33, 0.43), (0.52, 0.58))
def proud(g, n):
    y = g[:, 1]; a = np.arctan2(g[:, 2], g[:, 0])
    d = 0.0
    for k, (y0, y1) in enumerate(BANDS):
        torn = 1.0 if k == 1 else 1.0 * (np.sin(a * 1.0 + 0.6) > -0.3 + 0.4 * nz(g, 40, 5))
        d = d + smooth(0.002, 0.0, np.maximum(y0 - y, y - y1)) * 0.0012 * torn
    d = d + smooth(0.06, 0.0, np.abs(np.sin(a))) * 0.0 + smooth(0.012, 0.0, np.abs(np.cos(a))) * 0.0007 * (y < H1 - 0.04)
    return d + nz(g, 200, 6) * 0.0003
displace(cone, proud)
shade(cone, 0.6)
SMEAR = np.array([0.08, 0.26, 0.11])
def ccol(g, n):
    y = g[:, 1]; a = np.arctan2(g[:, 2], g[:, 0])
    c = hexmix(0xe8501a, 0xff7a2a, smooth(-0.5, 0.5, nz(g, 30, 7, 2)))
    c = c + (C(0xf0a070) - c) * (smooth(0.2, 0.7, y) * smooth(-0.2, 0.8, n[:, 1] + n[:, 0] * 0.3) * 0.35)[:, None]   # sun-faded
    for k, (y0, y1) in enumerate(BANDS):
        torn = 1.0 if k == 1 else (np.sin(a + 0.6) > -0.3 + 0.4 * nz(g, 40, 5)) * 1.0
        inb = (y > y0) & (y < y1)
        band = hexmix(0xd8dcdc, 0xf4f6f6, smooth(-0.5, 0.5, nz(g, 400, 8)))
        band = band * (1 - 0.12 * (np.abs(np.sin(a * 60 + y * 200)) > 0.9))[:, None]   # the prism grid
        c = np.where((inb * torn > 0)[:, None], band, c)
        # the glue left where the torn band was
        c = np.where((inb * (1 - torn) > 0)[:, None], c * 0.82 + C(0xc8b890) * 0.18, c)
    grime = smooth(0.2, 0.05, y) * smooth(0.3, 0.7, nz(g, 25, 9, 2) * 0.5 + 0.5)
    c = c + (hexmix(0x4a4038, 0x6a5a48, smooth(-0.5, 0.5, nz(g, 200, 10))) - c) * (grime * 0.7)[:, None]
    sm = smooth(0.09, 0.0, np.linalg.norm((g - SMEAR) / [1, 1.6, 1], axis=1)) * smooth(-0.2, 0.5, np.sin(g[:, 1] * 180 + g[:, 0] * 90))
    c = c + (C(0x141210) - c) * (np.clip(sm, 0, 1) * 0.85)[:, None]
    sc = smooth(0.95, 0.99, np.abs(np.sin(y * 300 + a * 7 + nz(g, 12, 11) * 4))) * smooth(0.3, 0.6, nz(g, 8, 12))
    c = c + (C(0xffc8a0) - c) * (sc * 0.6)[:, None]
    return c
paint(cone, ccol, edge=0xffa070)
give(cone, M_PVC)
main = join([rb, cone], 'main')
xform(main, ROT)
main.data.name = 'main'
print('[traffic_cone] tris', tris(main))
finish_pixel([main], 'traffic_cone', tpm=36, poly=1200, spikes=0.9)
