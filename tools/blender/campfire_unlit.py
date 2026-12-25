"""
FIRE PIT (src/content/furniture/b_survival.ts, 'campfire_unlit'): furniture frame, one mesh 'main'.

Nine fieldstones set in a ring, each its own shape, flat-faced and rounded, sooted black on the inside faces and
spotted with lichen outside; a bed of old ash, pale grey and powdery, lumps of charcoal and a burnt-through log end in
it; over it a teepee of five split logs, bark still on the outsides, pale split faces with the grain showing, and a
nest of kindling and twisted newspaper pushed in at the bottom ready for a match.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)
M_STONE = material('cf_stone', grain=(160, 0.12), ao=(0.02, 0.65), cav=0.12, surf='matte')
M_ASH = material('cf_ash', grain=(400, 0.14), ao=(0.02, 0.6), surf='matte')
M_WOOD = material('cf_wood', grain=(300, 0.06), ao=(0.012, 0.65), cav=0.1, surf='wood', streak=('y', 4.0, 180.0, 0.3))
M_PAPER = material('cf_paper', grain=(500, 0.08), ao=(0.008, 0.6), cav=0.1, surf='paper')
rnd = np.random.RandomState(16)
stones = []
for i in range(9):
    a = i / 9 * math.pi * 2 + rnd.uniform(-0.12, 0.12)
    rr = 0.36 + rnd.uniform(-0.02, 0.02)
    sx, sy, sz = rnd.uniform(0.08, 0.1), rnd.uniform(0.06, 0.085), rnd.uniform(0.065, 0.085)
    st = blob(f'stone{i}', lambda x, y, z, sx=sx, sy=sy, sz=sz: (x * sx, np.maximum(y, -0.6) * sy, z * sz), 8)
    seed = 20 + i
    # flat fracture faces cut into a rounded cobble
    def fl(g, seed=seed):
        out = g.copy()
        for k in range(3):
            nrm = np.array([math.cos(seed * 2.1 + k * 2.3), 0.35 * math.sin(seed + k), math.sin(seed * 2.1 + k * 2.3)]); nrm /= np.linalg.norm(nrm)
            d = out @ nrm - 0.05
            out = out - np.maximum(d, 0)[:, None] * nrm[None, :] * 0.8
        return out
    warp(st, fl)
    displace(st, lambda g, n, seed=seed: nz(g, 30, seed, 2) * 0.006 + nz(g, 120, seed + 50) * 0.0015)
    xform(st, M(T(math.cos(a) * rr, sy * 0.55, math.sin(a) * rr), RY(-a + rnd.uniform(-0.4, 0.4)), RX(rnd.uniform(-0.15, 0.15))))
    shade(st)
    tone = rnd.uniform(0, 1)
    def scol(g, n, a=a, tone=tone, seed=seed):
        c = hexmix([0x7a7670, 0x8a8478, 0x6a6a6e][int(tone * 3)], 0xa8a294, smooth(-0.6, 0.6, nz(g, 40, seed + 1, 2)))
        inward = -(g[:, 0] * math.cos(a) + g[:, 2] * math.sin(a)) / 0.36
        rad = np.hypot(g[:, 0], g[:, 2])
        soot = smooth(0.34, 0.27, rad) * smooth(-0.2, 0.5, nz(g, 50, seed + 2) + 0.3)
        c = c * (1 - 0.8 * soot)[:, None]
        lich = smooth(0.6, 0.8, nz(g, 90, seed + 3) * 0.5 + 0.5) * smooth(0.36, 0.42, rad) * (n[:, 1] > -0.2)
        c = c + (hexmix(0x8a9a5a, 0xb8b878, smooth(-0.5, 0.5, nz(g, 300, seed + 4))) - c) * (lich * 0.8)[:, None]
        return c
    paint(st, scol)
    give(st, M_STONE)
    stones.append(st)
# the ash bed
ash = blob('ash', lambda x, y, z: (x * 0.3, np.maximum(y, -0.3) * 0.022 + 0.008, z * 0.3), 14)
displace(ash, lambda g, n: nz(g, 25, 60, 2) * 0.006 * smooth(0.0, 0.5, n[:, 1]))
shade(ash)
paint(ash, lambda g, n: hexmix(0x5a5650, 0xb8b4ac, smooth(-0.4, 0.6, nz(g, 50, 61, 2))) * (1 - 0.6 * smooth(0.55, 0.85, nz(g, 70, 62) * 0.5 + 0.5))[:, None])
give(ash, M_ASH)
coals = []
for i in range(9):
    a = rnd.uniform(0, math.pi * 2); rr = rnd.uniform(0.05, 0.24)
    cc = blob(f'coal{i}', lambda x, y, z: (x * 0.022, y * 0.014, z * 0.018), 4)
    displace(cc, lambda g, n, i=i: nz(g, 300, 70 + i) * 0.003)
    xform(cc, M(T(math.cos(a) * rr, 0.022, math.sin(a) * rr), RY(rnd.uniform(0, 3))))
    coals.append(cc)
coal = join(coals, 'coals'); shade(coal)
paint(coal, lambda g, n: hexmix(0x0c0a0a, 0x2a2624, smooth(-0.5, 0.5, nz(g, 400, 80))) * (1 + 0.6 * (np.abs(np.sin(g[:, 0] * 900)) > 0.9))[:, None])
give(coal, M_ASH)
# the logs: split quarters, bark on the round side, leaning in to a point
logs = []
TOP = np.array([0.0, 0.36, 0.0])
for i in range(5):
    a = i / 5 * math.pi * 2 + 0.3
    foot = np.array([math.cos(a) * 0.22, 0.02, math.sin(a) * 0.22])
    d = TOP - foot; L = np.linalg.norm(d); d /= L
    ring = []
    for k in range(13):
        t = k / 12 * (math.pi / 2)
        ring.append((math.cos(t) * 0.048, math.sin(t) * 0.048))
    prof = lambda t, ring=ring: [(0.0, 0.0)] + ring
    lg = sweep(f'log{i}', None, prof, path=[foot + d * (L * s) for s in np.linspace(-0.05, 1.08, 14)], up=tuple(np.cross(d, [0, 1, 0]) / (np.linalg.norm(np.cross(d, [0, 1, 0])) + 1e-9)))
    xform(lg, M(T(*foot), look(d), RY(a * 1.7 + i), look(d).T, T(*(-foot))))
    displace(lg, lambda g, n, i=i: nz(g * [1, 3, 1], 80, 90 + i, 2) * 0.002)
    shade(lg, 0.8)
    def lcol(g, n, foot=foot, d=d, i=i):
        rel = g - foot; along = rel @ d
        radial = np.linalg.norm(rel - np.outer(along, d), axis=1)
        bark = smooth(0.036, 0.044, radial)
        ba = hexmix(0x3a2a1c, 0x5a4430, smooth(-0.5, 0.5, nz(g * [1, 4, 1], 120, 100 + i, 2)))
        ba = ba * (1 - 0.4 * (np.abs(np.sin(g[:, 1] * 400 + nz(g, 40, 101 + i) * 5)) > 0.85))[:, None]
        wd = hexmix(0xa8885a, 0xc8a878, smooth(-0.5, 0.5, nz(g, 60, 102 + i)))
        c = wd + (ba - wd) * bark[:, None]
        c = c * (1 - 0.5 * smooth(0.12, 0.0, along))[:, None]                # charred at the foot from the last fire
        return c
    paint(lg, lcol)
    give(lg, M_WOOD)
    logs.append(lg)
# kindling and twists of newspaper in the bottom
K = []
for i in range(7):
    a = rnd.uniform(0, math.pi * 2); r0 = rnd.uniform(0.02, 0.1)
    p0 = np.array([math.cos(a) * r0, 0.03, math.sin(a) * r0]); p1 = p0 + [rnd.uniform(-0.08, 0.08), rnd.uniform(0.05, 0.11), rnd.uniform(-0.08, 0.08)]
    K.append(skin_tube(f'k{i}', [tuple(p0), tuple((p0 + p1) / 2 + [0.005, 0, 0]), tuple(p1)], [0.007, 0.006, 0.004], 1))
kin = join(K, 'kindling'); shade(kin)
paint(kin, lambda g, n: hexmix(0x6a5034, 0xa08060, smooth(-0.5, 0.5, nz(g, 200, 110))))
give(kin, M_WOOD)
NP = []
for i in range(3):
    a = i * 2.1 + 0.5
    b = blob(f'news{i}', lambda x, y, z: (x * 0.03, y * 0.022, z * 0.045), 7)
    displace(b, lambda g, n, i=i: np.abs(nz(g, 140, 120 + i, 2)) * -0.008)
    xform(b, M(T(math.cos(a) * 0.07, 0.04, math.sin(a) * 0.07), RY(-a)))
    NP.append(b)
news = join(NP, 'news'); shade(news)
paint(news, lambda g, n: hexmix(0xd8d4c4, 0xe8e4d8, smooth(-0.5, 0.5, nz(g, 200, 130))) * (1 - 0.35 * (np.abs(np.sin(g[:, 1] * 900 + g[:, 0] * 200)) > 0.75))[:, None])
give(news, M_PAPER)
main = join(stones + [ash, coal] + logs + [kin, news], 'main')
main.data.name = 'main'
print('[campfire_unlit] tris', tris(main))
finish_pixel([main], 'campfire_unlit', tpm=36, poly=2600, spikes=0.95)
