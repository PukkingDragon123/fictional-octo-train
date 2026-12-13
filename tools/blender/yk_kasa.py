"""
KASA-OBAKE (src/creatures/species/yk_tsukumo.ts, buildKasa): an old wagasa that turned. Parts, each in its rig
frame: 'canopy' (pivot at the runner, the furled umbrella standing up 0.86), 'leg' (the hop frame: the geta on the
ground and the bamboo handle become a leg bent the wrong way at a lashed knee), 'tongue' (pivot at the mouth).
The great eye and its lid stay in code (they blink and roll).

Oiled washi in deep red, pleated between bamboo ribs, the white janome ring, black-lacquered cap; the paper has gone
soft and blotched with damp, split open across the front into a mouth crammed with a person's teeth, wet and dark
inside, and torn round the eye; a newer paper patch is lifting at its corners, a flap hangs off one rib.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from ykit import *

reset(20); mats(globals())
H, N = 0.86, 24
def kasaR(y, a):
    f = np.clip(y / H, 0, 1)
    base = 0.022 + 0.285 * (1 - f) ** 0.85 * (1 + 0.12 * np.sin(f * np.pi))
    pleat = 0.935 + 0.065 * np.cos(a * N / 2) * (0.87 + 0.13 * np.minimum(1, f * 1.2) ** 3)   # folds between the ribs
    return base * pleat
EY, MOUTH_Y = 0.42, 0.215

# ------------------------------------------------------------------ the canopy: one sheet of paper, pleated
rows = []
NY, NA = 32, 72
for j in range(NY + 1):
    y = j / NY * H
    row = []
    for i in range(NA):
        a = i / NA * 2 * math.pi
        hem = (0.012 * math.sin(a * 7.3) + 0.01 * math.sin(a * 3.1 + 1)) if j == 0 else 0
        r = float(kasaR(y, a))
        row.append((math.cos(a) * r, y + hem, math.sin(a) * r))
    rows.append(row)
can = grid_mesh('paper', rows, close_u=True)
# torn open: the mouth across the front and round the eye, ragged, and a split on the flank
def torn(c):
    a = np.arctan2(c[:, 2], c[:, 0]); y = c[:, 1]
    rag = nz(c, 70, 3) * 0.022 + nz(c, 200, 4) * 0.008
    mouth = (np.abs(a - math.pi / 2) < 0.62 + rag * 6) & (np.abs(y - MOUTH_Y) < 0.045 + 0.03 * np.cos((a - math.pi / 2) * 2.4) + rag)
    eye = np.hypot((a - math.pi / 2) * float(kasaR(EY, math.pi / 2)), y - EY) < 0.078 + rag * 0.5
    flank = (np.abs(a - math.radians(292)) < 0.1 + rag * 3) & (np.abs(y - 0.5) < 0.07 + rag)
    return mouth | eye | flank
bm = bmesh.new(); bm.from_mesh(can.data)
dead = [f for f in bm.faces if torn(np.array([[f.calc_center_median().x, f.calc_center_median().z, -f.calc_center_median().y]]))[0]]
bmesh.ops.delete(bm, geom=dead, context='FACES')
bm.to_mesh(can.data); bm.free(); can.data.update()
# the torn lips curl outward
def curl(g):
    a = np.arctan2(g[:, 2], g[:, 0])
    k = np.exp(-((a - math.pi / 2) / 0.8) ** 2) * np.exp(-((g[:, 1] - MOUTH_Y) / 0.09) ** 2)
    rr = np.hypot(g[:, 0], g[:, 2]) + 1e-6
    out = 1 + k * 0.12
    return np.c_[g[:, 0] * out, g[:, 1] + k * np.sign(g[:, 1] - MOUTH_Y) * 0.012, g[:, 2] * out]
warp(can, curl)
solidify(can, 0.0022, 0.0)
def paper_col(g, n):
    f = g[:, 1] / H
    a = np.arctan2(g[:, 2], g[:, 0])
    red = hexmix(0x6a1a14, 0x9a2c1e, smooth(-0.6, 0.6, nz(g, 30, 5, 2)) * 0.6 + 0.4 * (0.5 + 0.5 * np.cos(a * N / 2)))
    ring = smooth(0.575, 0.585, f) * smooth(0.705, 0.695, f)                     # the janome ring
    c = red + (hexmix(0xd8cbb0, 0xeee4cc, smooth(-0.5, 0.5, nz(g, 80, 6))) - red) * ring[:, None]
    c = c + (C(0x241010) - c) * smooth(0.915, 0.93, f)[:, None]                    # lacquered top
    damp = smooth(0.25, 0.6, nz(g, 14, 7, 2)) * smooth(0.5, 0.0, f)              # water marks low down, tide lines
    c = c + (C(0x3a1610) - c) * (damp * 0.55)[:, None]
    tide = np.exp(-((nz(g, 14, 7, 2) - 0.25) / 0.03) ** 2) * smooth(0.5, 0.0, f)
    c = c + (C(0x24100c) - c) * (tide * 0.6)[:, None]
    mould = smooth(0.55, 0.75, nz(g, 90, 8, 2)) * 0.5
    c = c + (C(0x5a5a3a) - c) * mould[:, None]
    # the inside of the paper: dark, the light coming through between the ribs
    rr = np.c_[g[:, 0], np.zeros(len(g)), g[:, 2]]; rr /= (np.linalg.norm(rr, axis=1)[:, None] + 1e-9)
    inner = smooth(0.1, -0.3, np.sum(n * rr, axis=1))
    return c + (c * 0.35 - c) * inner[:, None]
hard(can, M_PAPER, paper_col, edge=0x3a120c)
parts_c = [can]

# ribs on the inner folds and stays from the runner, bamboo strips
ribs = []
for k in range(0, N, 1):
    a = (k + 0.5) / N * 2 * math.pi if False else (2 * k + 1) * math.pi / N
    pts = [(math.cos(a) * float(kasaR(y, a)) * 0.965, y, math.sin(a) * float(kasaR(y, a)) * 0.965) for y in np.linspace(0.005, H * 0.93, 12)]
    ribs.append(sweep(f'rib{k}', pts, lambda t: [(math.cos(b) * 0.0032, math.sin(b) * 0.0022) for b in np.linspace(0, 2 * math.pi, 5, endpoint=False)], n=16))
    if k % 2 == 0:
        c3 = float(kasaR(0.23, a)) * 0.9
        ribs.append(sweep(f'stay{k}', [(math.cos(a) * 0.03, 0.1, math.sin(a) * 0.03), (math.cos(a) * c3, 0.23, math.sin(a) * c3)], lambda t: [(math.cos(b) * 0.0026, math.sin(b) * 0.0026) for b in np.linspace(0, 2 * math.pi, 5, endpoint=False)], n=4))
rib = join(ribs, 'ribs')
hard(rib, M_BAMBOO, lambda g, n: hexmix(0x5a3e1e, 0x8a6a3a, smooth(-0.5, 0.5, nz(g, 300, 9))))
parts_c.append(rib)
# the runner bound with thread, the lacquered cap with its vermilion band and hanging loop
run = lathe('runner', [(0, -0.07), (0.014, -0.07), (0.034, -0.05), (0.04, -0.01), (0.034, 0.08), (0.02, 0.13), (0, 0.14)], 16)
hard(run, M_WOOD, lambda g, n: hexmix(0x4a3018, 0x6a4a2a, smooth(-0.5, 0.5, nz(g * [1, 4, 1], 200, 10))))
parts_c += [run, coil('thread', (0, 0.02, 0), (0, 1, 0), 0.05, 0.04, 0.0024, 7, (0x2a1e36, 0x4a3a5a))]
cap = lathe('cap', [(0, H - 0.08), (0.028, H - 0.08), (0.032, H - 0.03), (0.024, H + 0.04), (0.012, H + 0.1), (0, H + 0.12)], 16)
hard(cap, M_LACQ, lambda g, n: hexmix(0x0e0a0a, 0x2a1a16, smooth(-0.5, 0.5, nz(g, 300, 11))) + (C(0xb83a20) - C(0x0e0a0a)) * np.exp(-((g[:, 1] - (H - 0.035)) / 0.006) ** 2)[:, None])
loop = sweep('loop', None, lambda t: [(math.cos(b) * 0.0042, math.sin(b) * 0.0042) for b in np.linspace(0, 2 * math.pi, 6, endpoint=False)], path=[(math.sin(a) * 0.032, H + 0.15 + math.cos(a) * 0.035, 0) for a in np.linspace(0, 2 * math.pi, 25)], caps=False)
parts_c += [cap, hard(loop, M_STRAW, lambda g, n: hexmix(0x3a2414, 0x5a3a20, smooth(-0.5, 0.5, nz(g, 500, 12))))]
# the hemp tie wound twice round the waist, a loose end and a tassel
for dy in (0, 0.022):
    y = 0.31 + dy
    rt = float(kasaR(y, 0)) + 0.0045
    pts = [(math.cos(a) * rt, y + math.sin(a * 2) * 0.004, math.sin(a) * rt) for a in np.linspace(0, 2 * math.pi, 33)]
    parts_c.append(rope(f'tie{dy}', pts, 0.0048, 2, 900, n=64, col=(0x8a6a38, 0xc4a468)))
a = math.pi * 1.05; r = float(kasaR(0.32, a)) + 0.012; x, z = math.cos(a) * r, math.sin(a) * r
parts_c.append(rope('tend', [(x, 0.32, z), (x * 1.08, 0.24, z * 1.08), (x * 1.12, 0.14, z * 1.06)], 0.0045, 2, 900, n=24, col=(0x8a6a38, 0xc4a468)))
tas = lathe('tassel', [(0.004, 0.14), (0.012, 0.125), (0.017, 0.08), (0.013, 0.05), (0, 0.048)], 10, m=T(x * 1.12, 0, z * 1.06))
displace(tas, lambda g, n: np.sin(np.arctan2(g[:, 2] - z * 1.06, g[:, 0] - x * 1.12) * 22) * 0.0012)
parts_c.append(hard(tas, M_STRAW, lambda g, n: hexmix(0x7a5a2a, 0xb89858, smooth(-0.5, 0.5, nz(g * [3, 0.3, 3], 400, 13)))))
# the dark wet inside of the mouth, the gums and a person's teeth crowded in two rows
inside = ellipsoid('maw', (0, MOUTH_Y, 0.11), (0.19, 0.09, 0.125), None, 8)
parts_c.append(hard(inside, M_FLESH, lambda g, n: hexmix(0x1e0608, 0x4a1418, smooth(-0.5, 0.5, nz(g, 120, 14)))))
ru, rl = float(kasaR(0.255, math.pi / 2)) - 0.012, float(kasaR(0.176, math.pi / 2)) - 0.012
ucurve = lambda t: (math.cos(math.pi / 2 - 0.5 + t * 1.0) * ru, 0.258, math.sin(math.pi / 2 - 0.5 + t * 1.0) * ru)
lcurve = lambda t: (math.cos(math.pi / 2 - 0.44 + t * 0.88) * rl, 0.172, math.sin(math.pi / 2 - 0.44 + t * 0.88) * rl)
parts_c.append(gum('ugum', [ucurve(t) for t in np.linspace(0, 1, 16)], (0.007, 0.006)))
parts_c.append(gum('lgum', [lcurve(t) for t in np.linspace(0, 1, 16)], (0.007, 0.006)))
parts_c.append(teeth_row('ut', lambda t: (lambda p: (p[0], p[1] - 0.003, p[2]))(ucurve(t)), 11, (0, -1, 0.1), 0.026, 0.011, 15, gaps=(7,), rot_fn=lambda t: -(t - 0.5) * 1.0))
parts_c.append(teeth_row('lt', lambda t: (lambda p: (p[0], p[1] + 0.003, p[2]))(lcurve(t)), 10, (0, 1, 0.1), 0.02, 0.0105, 16, gaps=(2, 8), rot_fn=lambda t: -(t - 0.5) * 0.9))
# the socket round the eye: a roll of paper skin
ring = [(math.cos(q) * 0.083, math.sin(q) * 0.083, 0) for q in np.linspace(0, 2 * math.pi, 25)]
sock = sweep('sock', None, lambda t: [(math.cos(b) * 0.016 * (1 + 0.25 * math.sin(t * 19)), math.sin(b) * 0.011) for b in np.linspace(0, 2 * math.pi, 8, endpoint=False)], path=ring, up=(0, 0, 1), caps=False)
xform(sock, M(T(0, EY, float(kasaR(EY, math.pi / 2)) - 0.02), RX(-0.3)))
parts_c.append(hard(sock, M_PAPER, lambda g, n: hexmix(0x5a1610, 0x8a2a1c, smooth(-0.5, 0.5, nz(g, 200, 17))), edge=0x2a0c08))
# a newer patch pasted over an old tear, its corners lifting; a flap hanging off a rib on the flank
a0, a1 = math.radians(225), math.radians(250)
pr = [[(math.cos(a) * (float(kasaR(y, a)) + 0.004 + (0.006 if (i in (0, 6) and j == 0) else 0)), y, math.sin(a) * (float(kasaR(y, a)) + 0.004)) for i, a in enumerate(np.linspace(a0, a1, 7))] for j, y in enumerate(np.linspace(0.36, 0.44, 5))]
patch = grid_mesh('patch', pr); solidify(patch, 0.0012)
parts_c.append(hard(patch, M_PAPER, lambda g, n: hexmix(0xa83c28, 0xc04a30, smooth(-0.5, 0.5, nz(g, 200, 18))), edge=0x6a2016))
af = math.radians(300); p0 = np.array([math.cos(af) * float(kasaR(0.52, af)), 0.52, math.sin(af) * float(kasaR(0.52, af))])
flap = sweep('flap', [tuple(p0), tuple(p0 * [1.25, 1, 1.2] + [0, -0.05, 0]), tuple(p0 * [1.34, 1, 1.14] + [0, -0.12, 0])], lambda t: [(x_ * 0.026 * (1 - 0.5 * t), 0.0012 * y_) for (x_, y_) in [(-1, -1), (1, -1), (1, 1), (-1, 1)]], n=12, up=(0, 0, 1))
parts_c.append(hard(flap, M_PAPER, lambda g, n: hexmix(0x5a1610, 0x8a2a1c, smooth(-0.5, 0.5, nz(g, 200, 19))), edge=0x2a0c08))
canopy = join(parts_c, 'canopy')

# ------------------------------------------------------------------ the leg: the handle, jointed wrong
kn = (0, 0.27, -0.085)
lp = [bamboo('shank', (0, 0.07, 0.012), kn, 0.017, 0.019, nodes=(0.35, 0.7)), bamboo('thighb', kn, (0, 0.56, 0), 0.019, 0.015, nodes=(0.3, 0.62))]
knee = ellipsoid('knee', kn, (0.026, 0.028, 0.026), None, 5)
lp.append(hard(knee, M_BAMBOO, lambda g, n: hexmix(0x6a5428, 0x9a8040, smooth(-0.5, 0.5, nz(g, 300, 20)))))
lp += [coil('lash1', (0, kn[1] - 0.03, kn[2] + 0.004), (0, 1, 0.25), 0.06, 0.028, 0.0028, 8, (0x5a3a1c, 0x8a6a3a)),
       coil('lash2', (0, 0.085, 0.012), (0, 1, -0.15), 0.045, 0.021, 0.0028, 6, (0x7a5a30, 0xa88a50)),
       coil('lash3', (0, 0.47, -0.012), (0, 1, 0.15), 0.08, 0.019, 0.0028, 10, (0x3a2414, 0x6a4a28))]
lp += [rope(f'strap{sx}', [(0, 0.1, 0.012), (sx * 0.03, 0.09, 0.02), (sx * 0.046, 0.072, 0.0)], 0.0028, 2, 1500, n=12, col=(0x6a4a24, 0x9a7a48)) for sx in (-1, 1)]
lp.append(geta('geta', (0, 0, 0), 1.05, worn=1.0))
leg = join(lp, 'leg')

# ------------------------------------------------------------------ the tongue (pivot at the mouth)
def tc(t): return (math.sin(t * 3) * 0.025, -t * 0.36 + t * t * 0.1, 0.02 + t * 0.16 - t * t * 0.08)
tg = sweep('tongue', [tc(t) for t in np.linspace(0, 1, 10)], lambda t: [(math.cos(b) * 0.046 * (1 - 0.55 * t) * (1 - 0.0 * t), math.sin(b) * 0.013 * (1 - 0.4 * t) - (0.004 * (1 - t) if math.sin(b) > 0.7 else 0)) for b in np.linspace(0, 2 * math.pi, 12, endpoint=False)], n=24, up=(0, 0, 1))
subsurf(tg, 1)
displace(tg, lambda g, n: nz(g, 300, 21) * 0.0012 - np.exp(-(g[:, 0] / 0.006) ** 2) * 0.002 * smooth(0.0, 0.5, n[:, 2]))
tg = hard(tg, M_FLESH, lambda g, n: hexmix(0xa83848, 0xe07080, smooth(-0.5, 0.5, nz(g, 200, 22)) * 0.7 + 0.3 * smooth(0.0, 0.8, n[:, 2])) + (C(0x5a1a26) - C(0xa83848)) * smooth(-0.1, -0.35, g[:, 1])[:, None] * 0.4)
tg.name = 'tongue'

finish([canopy, leg, tg], 1024, 512, 'yk_kasa')
