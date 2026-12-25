"""
TOILET (src/content/furniture/a_bath.ts, 'toilet'): a close-coupled porcelain toilet against the back wall (furniture
frame: tile centre x = z = 0, floor y = 0, wall at -z), one mesh 'main'.

Turned and swept vitreous china: a waisted pedestal flaring into an elongated bowl with a rolled rim, the trapway's
swell up the back into the tank; a tank with a bevelled lid (cracked across one corner) and a chrome lever; the
white plastic seat down on the rim, the lid tipped back against the tank, chrome hinge bolts. Inside, still water
the colour of weak tea, a hard brown limescale ring at the waterline, rust streaks from the rim jets; grey grime
in the floor seam, the seat yellowed at the hinge; a braided supply hose to a crusted shutoff valve in the wall.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)
WZ = -0.44
M_CER = material('to_ceramic', grain=(300, 0.04), ao=(0.02, 0.6), cav=0.05, surf='ceramic', gloss=0.6)
M_PL = material('to_plastic', grain=(400, 0.05), ao=(0.012, 0.55), surf='plastic', gloss=0.3)
M_CH = material('to_chrome', grain=(500, 0.06), ao=(0.008, 0.5), wear=(0.5, 0.56, 0.4), surf='steel', gloss=0.8)
M_WAT = material('to_water', grain=(200, 0.04), ao=(0.01, 0.4), surf='liquid', gloss=0.9)
ZB = WZ + 0.42; ZT = WZ + 0.1
SZ = 1.25
def cer_col(g, n, wet=False):
    c = hexmix(0xe8e6e0, 0xf8f8f4, smooth(-0.5, 0.5, nz(g, 40, 1)))
    seam = smooth(0.03, 0.0, g[:, 1]) * smooth(0.25, 0.6, nz(g, 50, 2) * 0.5 + 0.5)
    c = c + (hexmix(0x5a544a, 0x7a7262, smooth(-0.5, 0.5, nz(g, 300, 3))) - c) * (seam * 0.8)[:, None]
    craz = (np.abs(np.sin(g[:, 0] * 300 + nz(g, 30, 4) * 6)) > 0.985) * smooth(0.2, 0.6, nz(g, 15, 5))
    return c * (1 - 0.18 * craz)[:, None]
# pedestal and bowl: one turned profile (out, over the rim, down inside), elongated front to back
prof = [(0.0, 0.0), (0.125, 0.0), (0.128, 0.012), (0.112, 0.04), (0.102, 0.12), (0.108, 0.2), (0.14, 0.26), (0.172, 0.31), (0.19, 0.355), (0.196, 0.378),
        (0.192, 0.392), (0.178, 0.394), (0.168, 0.384), (0.162, 0.37), (0.15, 0.33), (0.12, 0.29), (0.08, 0.25), (0.05, 0.215), (0.0, 0.205)]
bowl = lathe('bowl', prof, 48)
xform(bowl, M(T(0, 0, ZB), S(1, 1, SZ)))
# the trapway swelling up the back into the tank
neck = box('neck', (0, 0.27, ZB - 0.2), (0.24, 0.3, 0.2), None, 0.05, 3)
tank = box('tank', (0, 0.6, ZT), (0.44, 0.36, 0.18), None, 0.025, 3)
lid = box('tlid', (0, 0.795, ZT), (0.46, 0.034, 0.2), None, 0.012, 2)
for o in (bowl, neck, tank, lid): subdiv_edges(o, 1) if o is not bowl else None
cer = join([bowl, neck, tank, lid], 'ceramic')
shade(cer, 0.9)
WL = 0.25
def ccol(g, n):
    c = cer_col(g, n)
    inside = (np.hypot(g[:, 0], (g[:, 2] - ZB) / SZ) < 0.168) & (g[:, 1] > 0.2) & (g[:, 1] < 0.385)
    ring = smooth(0.02, 0.004, np.abs(g[:, 1] - WL - 0.008)) * inside
    c = c + (hexmix(0x7a4a22, 0xa06a32, smooth(-0.5, 0.5, nz(g, 200, 6))) - c) * (ring * 0.85)[:, None]
    a = np.arctan2(g[:, 2] - ZB, g[:, 0])
    streak = smooth(0.85, 0.97, np.abs(np.sin(a * 11))) * inside * smooth(WL, 0.36, g[:, 1]) * smooth(0.0, 0.5, nz(g * [1, 0.2, 1], 30, 7) + 0.3)
    c = c + (C(0x9a5a2a) - c) * (streak * 0.7)[:, None]
    c = c * (1 - 0.35 * inside * smooth(0.36, 0.26, g[:, 1]))[:, None]
    # the tank lid's crack across its front right corner, and dust on it
    cr = (np.abs(g[:, 0] - 0.12 - (g[:, 2] - ZT) * 1.4 + 0.004 * nz(g, 300, 8)) < 0.0018) & (g[:, 1] > 0.776)
    c = np.where(cr[:, None], C(0x4a4640, len(g)), c)
    c = c + (C(0xb8b0a0) - c) * (smooth(0.79, 0.81, g[:, 1]) * smooth(0.6, 1.0, n[:, 1]) * smooth(0.3, 0.7, nz(g, 60, 9) * 0.5 + 0.5) * 0.5)[:, None]
    return c
paint(cer, ccol)
give(cer, M_CER)
wat = blob('water', lambda x, y, z: (x * 0.118, np.maximum(y, -0.2) * 0.004 + WL, z * 0.118 * SZ + ZB), 10)
shade(wat)
paint(wat, lambda g, n: hexmix(0x8a7a50, 0xb0a070, smooth(-0.5, 0.5, nz(g, 60, 10))))
give(wat, M_WAT)
# the seat (down) and the lid (up, against the tank), hinge bolts
seat = torus('seat', 0.152, 0.024, 48, 10, c=(0, 0, 0), fn=lambda u, v: (0.0, 0.0))
xform(seat, M(T(0, 0.402, ZB + 0.01), S(1, 0.42, SZ * 1.02)))
ol = [(math.cos(t) * 0.185, math.sin(t) * 0.185 * SZ) for t in np.linspace(0, 2 * math.pi, 40)[:-1]]
slid = extrude('slid', ol, 0.024, None, 0.008, 2)
xform(slid, M(T(0, 0.405, ZB - 0.205), RX(-math.pi / 2 - 0.05), T(0, 0, 0.185 * SZ)))
pl = join([seat, slid], 'plastic')
shade(pl, 0.9)
paint(pl, lambda g, n: hexmix(0xe8e4d4, 0xf6f4ec, smooth(-0.5, 0.5, nz(g, 60, 11))) * (1 - 0.15 * smooth(ZB - 0.1, ZB - 0.2, g[:, 2]))[:, None] + C(0x302010) * (0.08 * smooth(ZB - 0.12, ZB - 0.2, g[:, 2]))[:, None])
give(pl, M_PL)
CH = []
for sx in (-1, 1):
    CH.append(cyl(f'hinge{sx}', (sx * 0.07, 0.402, ZB - 0.2), 0.016, 0.02, 16, None, 0.004))
CH.append(cyl('lever', (-0.16, 0.7, ZT + 0.096), 0.016, 0.012, 16, None, 0.003, axis='z'))
CH.append(box('arm', (-0.12, 0.7, ZT + 0.102), (0.08, 0.012, 0.008), None, 0.003, 2))
# the supply hose: braided steel from the wall valve up into the tank's foot
hose = skin_tube('hose', [(0.17, 0.12, WZ + 0.005), (0.17, 0.2, WZ + 0.04), (0.16, 0.34, WZ + 0.08), (0.14, 0.43, ZT)], [0.009, 0.009, 0.009, 0.009], 1)
displace(hose, lambda g, n: np.sin(g[:, 1] * 900 + np.arctan2(g[:, 2], g[:, 0]) * 6) * 0.0008)
CH.append(hose)
CH.append(cyl('valve', (0.17, 0.12, WZ + 0.02), 0.022, 0.04, 16, None, 0.005, axis='z'))
CH.append(box('vknob', (0.17, 0.12, WZ + 0.05), (0.05, 0.012, 0.012), None, 0.004, 2))
CH.append(cyl('flange', (0.17, 0.12, WZ - 0.002), 0.034, 0.008, 20, None, 0.002, axis='z'))
ch = join(CH, 'chrome'); shade(ch, 0.8)
paint(ch, lambda g, n: hexmix(0x8a9098, 0xd8dce0, smooth(-0.2, 0.9, n[:, 1] * 0.6 + nz(g, 80, 12) * 0.5)) * (1 - 0.3 * smooth(0.3, 0.7, nz(g, 200, 13) * 0.5 + 0.5) * (g[:, 1] < 0.2))[:, None] + C(0x6a5030) * (0.25 * (g[:, 1] < 0.2) * smooth(0.5, 0.8, nz(g, 150, 14) * 0.5 + 0.5))[:, None], edge=0xf4f6f8)
give(ch, M_CH)
main = join([cer, wat, pl, ch], 'main')
main.data.name = 'main'
print('[toilet] tris', tris(main))
finish_pixel([main], 'toilet', tpm=36, poly=1800, spikes=0.95)
