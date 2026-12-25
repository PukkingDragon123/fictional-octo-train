"""
BATHROOM SINK (src/content/furniture/a_bath.ts, 'sink_bathroom'): a pedestal basin against the back wall, furniture
frame, one mesh 'main'.

A turned porcelain pedestal flaring at the foot; the basin a soft-cornered slab with the bowl dished deep into it, a
rolled front lip, an overflow slot and a chrome drain; a chrome mixer with a swan spout and two cross handles capped
red and blue, crusted white with limescale round their feet; a rust-brown stain dripped from the spout to the drain,
grey grime in the bowl. On the deck a toothbrush in a frosted glass and a cracked bar of pink soap on its dish.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)
WZ = -0.44
M_CER = material('sk_ceramic', grain=(300, 0.04), ao=(0.02, 0.6), cav=0.05, surf='ceramic', gloss=0.6)
M_CH = material('sk_chrome', grain=(500, 0.06), ao=(0.008, 0.5), wear=(0.5, 0.56, 0.4), surf='steel', gloss=0.8)
M_PL = material('sk_plastic', grain=(400, 0.06), ao=(0.008, 0.5), surf='plastic', gloss=0.3)
M_GL = material('sk_glass', grain=(300, 0.04), ao=(0.008, 0.4), surf='glass', gloss=0.7)
ZC = WZ + 0.24
Y0, Y1 = 0.68, 0.85
ped = lathe('ped', [(0.0, 0.0), (0.13, 0.0), (0.132, 0.014), (0.11, 0.05), (0.085, 0.16), (0.075, 0.4), (0.08, 0.6), (0.1, 0.69), (0.0, 0.69)], 40)
xform(ped, M(T(0, 0, ZC - 0.04), S(1, 1, 0.8)))
ol = []
for k in range(4):
    cx, cz = (0.28 - 0.07) * (1 if k in (0, 3) else -1), (0.23 - 0.07) * (1 if k in (0, 1) else -1)
    a0 = k * math.pi / 2
    for t in np.linspace(0, math.pi / 2, 7):
        ol.append((cx + math.cos(a0 + t) * 0.07, cz + math.sin(a0 + t) * 0.07))
slab = extrude('slab', ol, Y1 - Y0, None, 0.018, 3)
xform(slab, T(0, Y0, ZC))
subdiv_edges(slab, 2)
cut_ = ellipsoid('bowlcut', (0, Y1 + 0.02, ZC + 0.03), (0.2, 0.15, 0.16), None, 16)
boolean(slab, cut_)
cer = join([ped, slab], 'ceramic')
shade(cer, 0.8)
DR = np.array([0, Y1 + 0.02 - 0.15, ZC + 0.03])
def ccol(g, n):
    c = hexmix(0xe8e6e0, 0xf8f8f4, smooth(-0.5, 0.5, nz(g, 40, 1)))
    inb = (np.hypot(g[:, 0] / 0.2, (g[:, 2] - ZC - 0.03) / 0.16) < 1.0) & (g[:, 1] < Y1 - 0.005) & (g[:, 1] > Y0 + 0.01)
    c = c * (1 - 0.15 * inb * smooth(Y1, Y0 + 0.02, g[:, 1]))[:, None]
    c = c + (C(0x8a8478) - c) * (inb * smooth(0.6, 0.85, nz(g, 70, 2) * 0.5 + 0.5) * 0.4)[:, None]
    # the rust stain from the spout down the back of the bowl to the drain
    st = inb * smooth(0.025, 0.0, np.abs(g[:, 0] - 0.004 * nz(g, 60, 3))) * smooth(ZC + 0.08, ZC - 0.1, g[:, 2])
    c = c + (hexmix(0x8a4a1a, 0xb06a2a, smooth(-0.5, 0.5, nz(g, 200, 4))) - c) * (st * 0.8)[:, None]
    c = c + (C(0x7a5a3a) - c) * (smooth(0.03, 0.012, np.linalg.norm(g - DR, axis=1)) * 0.6)[:, None]
    # the overflow slot under the front lip
    ov = (np.abs(g[:, 0]) < 0.022) & (np.abs(g[:, 1] - (Y1 - 0.035)) < 0.005) & (g[:, 2] > ZC + 0.12) & inb
    c = np.where(ov[:, None], C(0x1a1816, len(g)), c)
    seam = smooth(0.03, 0.0, g[:, 1]) * smooth(0.25, 0.6, nz(g, 50, 5) * 0.5 + 0.5)
    c = c + (C(0x5a544a) - c) * (seam * 0.8)[:, None]
    return c
paint(cer, ccol)
give(cer, M_CER)
# chrome: the mixer, handles, drain ring
CH = []
FZ = ZC - 0.17
CH.append(cyl('mbase', (0, Y1 + 0.012, FZ), 0.03, 0.024, 24, None, 0.005))
CH.append(skin_tube('spout', [(0, Y1 + 0.02, FZ), (0, Y1 + 0.1, FZ), (0, Y1 + 0.13, FZ + 0.04), (0, Y1 + 0.11, FZ + 0.1), (0, Y1 + 0.085, FZ + 0.11)], [0.014, 0.012, 0.011, 0.01, 0.01], 2))
CH.append(cyl('aer', (0, Y1 + 0.082, FZ + 0.11), 0.012, 0.012, 16, None, 0.002))
for sx in (-0.12, 0.12):
    CH.append(cyl(f'hb{sx}', (sx, Y1 + 0.02, FZ), 0.022, 0.04, 20, None, 0.004))
    for k in range(4):
        arm = skin_tube(f'ha{sx}{k}', [(sx, Y1 + 0.045, FZ), (sx + math.cos(k * math.pi / 2 + 0.4) * 0.035, Y1 + 0.047, FZ + math.sin(k * math.pi / 2 + 0.4) * 0.035)], [0.0065, 0.008], 1)
        CH.append(arm)
CH.append(torus('drain', 0.022, 0.004, 24, 6, c=tuple(DR + [0, 0.003, 0])))
ch = join(CH, 'chrome'); shade(ch, 0.8)
def chcol(g, n):
    c = hexmix(0x8a9098, 0xdce0e4, smooth(-0.3, 0.9, n[:, 1] * 0.6 + nz(g, 80, 6) * 0.5))
    lime = smooth(0.012, 0.0, g[:, 1] - Y1 - 0.004) * smooth(0.0, 0.6, nz(g, 200, 7) * 0.5 + 0.5)
    return c + (C(0xece8d8) - c) * (lime * 0.8)[:, None]
paint(ch, chcol, edge=0xf4f6f8)
give(ch, M_CH)
caps = []
for sx, col in ((-0.12, 0xc83028), (0.12, 0x2a5ac8)):
    cp = cyl(f'cap{sx}', (sx, Y1 + 0.054, FZ), 0.011, 0.008, 16, None, 0.003)
    paint(cp, lambda g, n, col=col: C(col, len(g)))
    give(cp, M_PL)
    caps.append(cp)
# the glass with its toothbrush, the soap on its dish
gl = lathe('glass', [(0, Y1), (0.026, Y1), (0.03, Y1 + 0.09), (0.027, Y1 + 0.09), (0.023, Y1 + 0.006), (0, Y1 + 0.006)], 20)
xform(gl, T(-0.2, 0, ZC - 0.13))
shade(gl, 0.9)
paint(gl, lambda g, n: hexmix(0xa8c4c8, 0xd8e8ec, smooth(-0.5, 0.5, nz(g, 100, 8))))
give(gl, M_GL)
tb = skin_tube('brush', [(-0.205, Y1 + 0.01, ZC - 0.13), (-0.19, Y1 + 0.1, ZC - 0.12), (-0.18, Y1 + 0.15, ZC - 0.115)], [0.0045, 0.0045, 0.005], 1)
bh = box('bristle', (-0.178, Y1 + 0.145, ZC - 0.106), (0.01, 0.022, 0.012), None, 0.002, 1)
br = join([tb, bh], 'toothbrush'); shade(br, 0.8)
paint(br, lambda g, n: np.where((g[:, 1] > Y1 + 0.132)[:, None] & (g[:, 2] > ZC - 0.112)[:, None], C(0xe8e8e0, len(g)), hexmix(0x3a8ab8, 0x5aa8d0, smooth(-0.5, 0.5, nz(g, 200, 9)))))
give(br, M_PL)
dish = box('dish', (0.2, Y1 + 0.006, ZC - 0.12), (0.1, 0.012, 0.07), None, 0.005, 2)
soap = blob('soap', lambda x, y, z: (x * 0.036, y * 0.012, z * 0.024), 8)
xform(soap, M(T(0.2, Y1 + 0.022, ZC - 0.12), RY(0.3)))
cr = cut(soap, [((0.205, 0, ZC - 0.12), (1, 0, 0.3))])
ds = join([dish, soap], 'soapdish'); shade(ds, 0.9)
paint(ds, lambda g, n: np.where((g[:, 1] > Y1 + 0.013)[:, None], hexmix(0xe8a8a8, 0xf4c4bc, smooth(-0.5, 0.5, nz(g, 200, 10))) * (1 - 0.5 * (np.abs(g[:, 0] - 0.205 - 0.3 * (g[:, 2] - ZC + 0.12)) < 0.0015))[:, None], C(0xe0dcd0, len(g))))
give(ds, M_PL)
main = join([cer, ch] + caps + [gl, br, ds], 'main')
main.data.name = 'main'
print('[sink_bathroom] tris', tris(main))
finish_pixel([main], 'sink_bathroom', tpm=36, poly=1800, spikes=0.95)
