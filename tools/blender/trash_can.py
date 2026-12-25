"""
WASTE BASKET (src/content/furniture/a_office.ts, 'trash_can'): an office wire-mesh bin in the furniture frame (tile
centre x = z = 0, floor y = 0), one mesh 'main'.

Black-enamelled steel wire: uprights and rings flaring up to a rolled rim, the enamel chipped to bright steel where
feet have kicked it, a dent pushed into one side; a solid pressed base. Inside, crumpled paper heaped over the rim:
ruled sheets, a yellowed memo, a balled scrap of the yellow wallpaper itself, a crushed paper cup with a coffee ring.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)
M_WIRE = material('tc_wire', grain=(400, 0.1), ao=(0.01, 0.6), wear=(0.62, 0.7, 0.35), surf='paint', gloss=0.3)
M_PAPER = material('tc_paper', grain=(500, 0.08), ao=(0.012, 0.65), cav=0.12, surf='paper')

R0, R1, Hh = 0.138, 0.168, 0.36
def rad(y): return R0 + (R1 - R0) * y / Hh
DENT = np.array([0.12, 0.2, 0.1]); DENT[[0, 2]] /= np.hypot(DENT[0], DENT[2]) / rad(0.2)
def dent(g):
    d = np.linalg.norm((g - DENT) / [1, 1.4, 1], axis=1)
    k = smooth(0.11, 0.0, d) * 0.028
    rr = np.hypot(g[:, 0], g[:, 2]); f = np.where(rr > 0.05, 1 - k / np.maximum(rr, 1e-3), 1)
    return np.stack([g[:, 0] * f, g[:, 1], g[:, 2] * f], 1)

P = []
N = 40
for i in range(N):
    a = i / N * math.pi * 2
    P.append(wire(f'up{i}', [(math.cos(a) * rad(y), y, math.sin(a) * rad(y)) for y in np.linspace(0.02, Hh, 10)], 0.0022, 5))
for k, y in enumerate(np.linspace(0.05, Hh - 0.04, 7)):
    P.append(torus(f'ring{k}', rad(y) + 0.002, 0.0026, 64, 5, c=(0, y, 0)))
P.append(torus('rim', rad(Hh) + 0.003, 0.0085, 64, 10, c=(0, Hh, 0)))
P.append(torus('foot', R0 + 0.004, 0.007, 48, 8, c=(0, 0.014, 0)))
base = lathe('base', [(0, 0.004), (R0 - 0.01, 0.004), (R0 + 0.002, 0.01), (R0 + 0.002, 0.024), (R0 - 0.004, 0.026), (0.05, 0.022), (0, 0.022)], 40)
P.append(base)
for o in P: warp(o, dent)
basket = join(P, 'basket')
shade(basket, 0.8)
def bcol(g, n):
    c = hexmix(0x1a1a1e, 0x2e2e34, smooth(-0.5, 0.5, nz(g, 90, 1)))
    # scuffs low down, a bloom of rust from the dent
    sc = smooth(0.12, 0.0, g[:, 1]) * smooth(0.2, 0.6, nz(g, 30, 2))
    c = c + (C(0x8a8a90) - c) * (sc * 0.5)[:, None]
    ru = smooth(0.08, 0.02, np.linalg.norm(g - DENT, axis=1)) * smooth(-0.3, 0.4, nz(g, 120, 3))
    c = c + (C(0x7a3a1a) - c) * (ru * 0.8)[:, None]
    return c
paint(basket, bcol, edge=lambda g, n: hexmix(0x4a4c52, 0x8a8e96, smooth(0.3, 0.8, nz(g, 200, 4))))
give(basket, M_WIRE)

# ---------------------------------------------------------------- the paper
def crumple(name, c, r, seed, sq=(1, 1, 1)):
    b = blob(name, lambda x, y, z: (x * r * sq[0], y * r * sq[1], z * r * sq[2]), 9)
    xform(b, T(*c))
    # sharp ridged creases: folded paper, not a lump
    displace(b, lambda g, n: (np.abs(nz(g, 60 / r * 0.02, seed, 2)) * -0.35 + nz(g, 25 / r * 0.02, seed + 1) * 0.25) * r)
    return b
papers = []
spec = [((0.04, 0.33, 0.03), 0.07, 'ruled'), ((-0.06, 0.32, -0.02), 0.062, 'memo'), ((0.0, 0.38, -0.06), 0.055, 'wall'),
        ((-0.02, 0.36, 0.07), 0.05, 'ruled'), ((0.07, 0.37, -0.05), 0.045, 'ruled'), ((-0.08, 0.37, 0.05), 0.042, 'memo')]
for i, (c, r, kind) in enumerate(spec):
    b = crumple(f'p{i}', c, r, 10 + i * 3)
    shade(b, 1.0)
    def pcol(g, n, kind=kind, i=i):
        if kind == 'wall':
            c0 = hexmix(0xc8b45a, 0xdcc874, smooth(-0.5, 0.5, nz(g, 200, 40)))
            st = np.abs(np.sin(g[:, 0] * 260 + g[:, 1] * 30)) > 0.9
            return c0 * (1 - 0.18 * st)[:, None]
        base_ = 0xf2f0e8 if kind == 'ruled' else 0xeee0a0
        c0 = C(base_, len(g)) * (0.94 + 0.06 * smooth(-0.5, 0.5, nz(g, 300, 41 + i)))[:, None]
        if kind == 'ruled':
            ln = np.abs(np.sin((g[:, 1] * 0.8 + 0.2 * g[:, 0]) * 500)) > 0.96
            c0 = c0 * (1 - 0.25 * ln)[:, None] + (C(0x6a80b0) * 0.25 * ln[:, None])
        return c0
    paint(b, pcol)
    give(b, M_PAPER)
    papers.append(b)
# the crushed paper cup, tipped on the heap
cup = lathe('cup', [(0, 0.0), (0.024, 0.0), (0.032, 0.08), (0.034, 0.084), (0.031, 0.084), (0.022, 0.004), (0, 0.004)], 20)
warp(cup, lambda g: np.stack([g[:, 0] * (1 - 0.45 * smooth(0.02, 0.08, g[:, 1]) * (g[:, 0] > 0)), g[:, 1], g[:, 2] * (1 + 0.1 * smooth(0.02, 0.08, g[:, 1]))], 1))
xform(cup, M(T(0.03, 0.385, 0.0), RZ(1.2), RY(0.4), T(0, -0.04, 0)))
shade(cup, 0.9)
paint(cup, lambda g, n: hexmix(0xe8e0d0, 0xf8f4ea, smooth(-0.5, 0.5, nz(g, 200, 50))) * (1 - 0.5 * (np.abs(np.sin(g[:, 1] * 200)) > 0.97))[:, None])
give(cup, M_PAPER)
main = join([basket] + papers + [cup], 'main')
main.data.name = 'main'
print('[trash_can] tris', tris(main))
finish_pixel([main], 'trash_can', tpm=36, poly=1800, spikes=0.9)
