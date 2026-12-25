"""
URINAL (src/content/furniture/a_bath.ts, 'urinal'): a wall-hung vitreous china urinal on the back wall, furniture
frame, one mesh 'main'.

A tall rounded shell with a deep scooped bowl and flared side guards, the rim rolled; a chrome flush valve up the
wall to the spud, a vacuum breaker and a stubby handle; in the trough a pink rubber screen round a worn-down blue
cake and a cigarette end. A yellow-brown stain runs down the back of the bowl to a hard limescale crust at the
drain; grime in the wall seam.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)
WZ = -0.44
M_CER = material('ur_ceramic', grain=(300, 0.04), ao=(0.02, 0.6), cav=0.05, surf='ceramic', gloss=0.6)
M_CH = material('ur_chrome', grain=(500, 0.06), ao=(0.008, 0.5), wear=(0.5, 0.56, 0.4), surf='steel', gloss=0.8)
M_RUB = material('ur_rubber', grain=(500, 0.08), ao=(0.008, 0.6), surf='rubber')
# the shell: one tall rounded-square body standing off the wall, deep at the bottom, shallow up top, scooped out
def sq(x, z, k):
    m = np.maximum(np.maximum(np.abs(x), np.abs(z)), 1e-6)
    return x * (1 - k) + x / m * k, z * (1 - k) + z / m * k
def depth(y): return 0.1 + 0.2 * smooth(0.7, -0.8, y)
def shell_fn(x, y, z):
    X, Z = sq(x, z, 0.45)
    X = np.clip(X, -1, 1); Z = np.clip(Z, -1, 1)
    return X * 0.18 * (1 - 0.1 * np.maximum(y, 0)), y * 0.36 + 0.58, np.where(Z > 0, Z * depth(y), Z * 0.015) + WZ + 0.02
shell = blob('shell', shell_fn, 20)
def cut_fn(x, y, z):
    X, Z = sq(x, z, 0.4)
    X = np.clip(X, -1, 1); Z = np.clip(Z, -1, 1)
    return X * 0.15 * (1 - 0.1 * np.maximum(y, 0)), y * 0.31 + 0.62, np.where(Z > 0, Z * (depth(y) * 0.92 + 0.03), Z * 0.01) + WZ + 0.045
cutter = blob('scoop', cut_fn, 18)
boolean(shell, cutter)
cer = shell
remesh(cer, 0.005); relax(cer, 0.5, 2); decimate(cer, 9000)
shade(cer)
DR = np.array([0, 0.32, WZ + 0.15])
def ccol(g, n):
    c = hexmix(0xe8e6e0, 0xf8f8f4, smooth(-0.5, 0.5, nz(g, 40, 1)))
    inb = (np.abs(g[:, 0]) < 0.15) & (g[:, 2] > WZ + 0.04) & (n[:, 2] < 0.6)
    stn = inb * smooth(0.06, 0.0, np.abs(g[:, 0] + 0.01 * nz(g, 40, 2))) * smooth(0.75, 0.4, g[:, 1]) * (g[:, 2] < WZ + 0.2)
    c = c + (hexmix(0xb08a3a, 0xc8a050, smooth(-0.5, 0.5, nz(g, 150, 3))) - c) * (stn * 0.65)[:, None]
    lime = smooth(0.07, 0.03, np.linalg.norm(g - DR, axis=1)) * smooth(0.3, 0.7, nz(g, 200, 4) * 0.5 + 0.5)
    c = c + (hexmix(0x9a8a6a, 0xd8d0b8, smooth(-0.5, 0.5, nz(g, 300, 5))) - c) * (lime * 0.85)[:, None]
    wall = smooth(WZ + 0.02, WZ, g[:, 2]) * smooth(0.3, 0.6, nz(g, 50, 6) * 0.5 + 0.5)
    c = c + (C(0x6a6458) - c) * (wall * 0.6)[:, None]
    return c
paint(cer, ccol)
give(cer, M_CER)
# the screen and cake in the trough, a cigarette end
scr = blob('screen', lambda x, y, z: (x * 0.065, np.maximum(y, -0.4) * 0.006, z * 0.05), 10)
xform(scr, T(*(DR + [0, 0.006, 0.0])))
displace(scr, lambda g, n: (np.abs(np.sin(g[:, 0] * 300)) > 0.7) * 0.0015 * (n[:, 1] > 0.5))
cake = blob('cake', lambda x, y, z: (x * 0.03, np.maximum(y, -0.3) * 0.012, z * 0.024), 8)
xform(cake, T(*(DR + [0.008, 0.012, 0.0])))
displace(cake, lambda g, n: nz(g, 200, 7) * 0.002)
butt = cyl('butt', tuple(DR + [-0.035, 0.012, 0.012]), 0.0045, 0.03, 10, RY(0.7), 0.001, axis='x')
sc = join([scr, cake, butt], 'screen'); shade(sc)
def scol(g, n):
    c = hexmix(0xd87aa0, 0xe898b8, smooth(-0.5, 0.5, nz(g, 200, 8)))
    ck = np.linalg.norm((g - (DR + [0.008, 0.012, 0])) / [0.032, 0.014, 0.026], axis=1) < 1.05
    c = np.where(ck[:, None], hexmix(0x3a7ac8, 0x8ab8e8, smooth(-0.5, 0.5, nz(g, 300, 9))), c)
    bt = np.linalg.norm(g - (DR + [-0.035, 0.012, 0.012]), axis=1) < 0.018
    c = np.where(bt[:, None], np.where((g[:, 0] > DR[0] - 0.035)[:, None], C(0xd8a060, len(g)), C(0xe8e4dc, len(g))), c)
    return c
paint(sc, scol)
give(sc, M_RUB)
# the flush valve: up from the spud to the valve body, breaker tube, handle
CH = []
CH.append(cyl('spud', (0, 0.925, WZ + 0.05), 0.022, 0.05, 16, None, 0.004))
CH.append(cyl('pipe', (0, 1.075, WZ + 0.05), 0.016, 0.31, 16))
CH.append(cyl('breaker', (0, 1.1, WZ + 0.05), 0.022, 0.06, 16, None, 0.004))
CH.append(cyl('body', (0, 1.27, WZ + 0.05), 0.04, 0.09, 24, None, 0.008))
CH.append(cyl('cap', (0, 1.33, WZ + 0.05), 0.034, 0.03, 24, None, 0.008))
CH.append(cyl('supply', (0, 1.27, WZ + 0.0), 0.016, 0.1, 16, None, 0.0, axis='z'))
CH.append(skin_tube('handle', [(0.035, 1.25, WZ + 0.05), (0.11, 1.255, WZ + 0.06)], [0.008, 0.007], 1))
CH.append(cyl('escut', (0, 1.27, WZ - 0.004), 0.03, 0.008, 20, None, 0.002, axis='z'))
ch = join(CH, 'chrome'); shade(ch, 0.8)
paint(ch, lambda g, n: hexmix(0x8a9098, 0xdce0e4, smooth(-0.3, 0.9, n[:, 1] * 0.6 + nz(g, 80, 10) * 0.5)) * (1 - 0.25 * smooth(0.5, 0.8, nz(g, 120, 11) * 0.5 + 0.5))[:, None], edge=0xf4f6f8)
give(ch, M_CH)
main = join([cer, sc, ch], 'main')
main.data.name = 'main'
print('[urinal] tris', tris(main))
finish_pixel([main], 'urinal', tpm=36, poly=1800, spikes=0.95)
