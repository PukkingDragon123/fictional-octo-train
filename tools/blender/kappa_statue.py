"""
THE KAPPA SHRINE's statue (furniture 'jp_kappa_shrine', src/content/furniture/zm_kisaragi.ts): one weathered granite
kappa squatting on two flat stones at the pond's edge, carved as one piece and worn soft: a pear of a body over
drawn-up knees, the shell on its back with its plates cut in as grooves, the arms one long sweep round the knees to
long fingers knit before the shins. Its head was broken off once and mortared back on the wrong way round: a crooked
collar of pale mortar with drips squeezed out, the skull turned right round and tipped back, staring over the shell
out of two deep empty sockets, the beak snapped off, a lipless mouth of small human teeth cut under it, rainwater in
the dish in its crown. Rain streaks, granite speckle, lichen crusting the tops, moss packed in every hollow. A faded
red bib, a straw rope round its middle hugging the stone, folded paper streamers. (The offerings before it, and the
weeds round it, stay in code.) Furniture frame: centred on the tile, standing on y = 0, facing +z.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)
B = 0.15
SCALE = M(T(0, B, -0.02), S(1.22), T(0, -B, 0))          # the figure is carved a little over life size

M_STONE = material('st_stone', grain=(90, 0.16), ao=(0.03, 0.7), cav=0.1, surf='ceramic')
M_MORTAR = material('st_mortar', grain=(160, 0.12), ao=(0.01, 0.5), surf='ceramic')
M_CLOTH = material('st_cloth', grain=(300, 0.14), ao=(0.012, 0.55), surf='cloth')
M_STRAW = material('st_straw', grain=(400, 0.2), ao=(0.008, 0.55), surf='organic')
M_PAPER = material('st_paper', grain=(500, 0.06), ao=(0.006, 0.4), surf='paper')
M_WATER = material('st_water', grain=(80, 0.08), ao=None, fleck=(160, 0.74, 0.5, 0xc8e0e0), surf='liquid')
M_MOSS = material('st_moss', grain=(500, 0.25), ao=(0.006, 0.5), surf='organic')

def ss(e0, e1, x):
    return smooth(e0, e1, x)
def wob(x, y, z, k):
    return np.sin(x * 9.1 + y * 3.7 + k) * np.sin(y * 7.3 - z * 5.1 + k * 2) * np.sin(z * 6.7 + x * 2.3 + k * 3)

# ------------------------------------------------------------------ the two flat stones it squats on
def slab(name, c, rx, h, rz, seed):
    """a flat field stone: an irregular many-sided outline, a flat top, chipped and worn at the edges"""
    rng = random.Random(seed)
    n = 11
    out = []
    for k in range(n):
        a = (k + rng.uniform(-0.3, 0.3)) / n * math.pi * 2
        r = rng.uniform(0.82, 1.0)
        out.append((math.cos(a) * rx * r, math.sin(a) * rz * r))
    ob = extrude(name, out[::-1] if False else out, h)
    bevel_mod(ob, h * 0.28, 3, angle=0.5)
    subsurf(ob, 2)
    xform(ob, T(c[0], c[1], c[2]))
    # chips, a sloped top, pits
    displace(ob, lambda g, n_: nz(g, 18, seed, 2) * 0.008 + nz(g, 70, seed + 1) * 0.002 - smooth(0.12, 0.04, cells(g, 30, seed + 2)[0]) * 0.006 * smooth(0.5, 0.9, 1 - np.abs(n_[:, 1])))
    return ob
s1 = slab('slab1', (0, 0, 0), 0.44, 0.1, 0.4, 1)
s2 = slab('slab2', (0.02, 0.085, -0.02), 0.34, 0.075, 0.3, 2)

# ------------------------------------------------------------------ the figure (pre-scale, the original's frame)
P = []
def body_fn(x, y, z):
    yn = (y + 1) / 2
    r = 0.125 + 0.07 * np.sin(np.pi * np.minimum(1, (1 - yn) * 1.05)) + ss(0.78, 0.92, yn) * 0.03 * (1 - ss(0.92, 1, yn))
    belly = np.maximum(0, z) * np.sin(np.pi * np.minimum(1, yn * 1.6)) * 0.04
    w = wob(x, y, z, 1) * 0.006
    X = x * (r * np.where((np.abs(x) > 0.5) & (yn > 0.75), 1.08, 1) + w)
    return X, B + yn * 0.44, z * (r * 0.86 + belly + w) - yn * 0.05 + yn * yn * 0.1
P.append(blob('body', body_fn, 22))
# the shell, its plates cut in as grooves, the margin scalloped
SX, SY, SZ = 0.205, 0.235, 0.12
SHM = M(T(0, B + 0.25, -0.1), RX(-0.35))
def groove_d(u, v):
    r = np.hypot(u, v)
    L = [np.abs(r - 0.8), np.abs(np.abs(u) - 0.3 - v * v * 0.08) + (r > 0.8)]
    for vv in (-0.45, -0.12, 0.2, 0.52): L.append(np.abs(v - vv) + (np.abs(u) > 0.3))
    for vv in (-0.38, 0.0, 0.38): L.append(np.abs(v - vv) + ((np.abs(u) < 0.3) | (r > 0.8)))
    for k in range(18):
        a = k / 18 * np.pi * 2; ca, sa = np.cos(a), np.sin(a)
        along = u * ca + v * sa; perp = np.abs(-u * sa + v * ca)
        L.append(perp + ((along < 0.8) | (along > 1.02)))
    return np.min(np.stack(L), 0)
def shell_fn(x, y, z):
    u, v = x, y
    a = np.arctan2(v, u); rim = 1 - ss(0, 0.35, -z)
    g = np.exp(-((groove_d(u, v) / 0.05) ** 2)) * 0.1
    sc = 1 + np.cos(a * 18) * 0.025 * rim
    w = wob(u, v, z, 2) * 0.03
    back = z <= 0
    X = np.where(back, u * SX * sc * (1 - g * 0.3), x * SX * 0.96)
    Y = np.where(back, v * SY * sc * (1 - g * 0.3), y * SY * 0.96)
    Z = np.where(back, z * SZ * (1 - g + w), z * 0.03)
    return X, Y, Z
sh = blob('shell', shell_fn, 30)
xform(sh, SHM)
P.append(sh)
# the legs: thigh, knee drawn up to the chest, shin, one worn sweep; long feet gripping the stone's edge
for s in (-1, 1):
    P.append(skin_tube(f'leg{s}', [(s * 0.09, B + 0.07, -0.02), (s * 0.12, B + 0.2, 0.1), (s * 0.13, B + 0.34, 0.21), (s * 0.135, B + 0.2, 0.25), (s * 0.13, B + 0.04, 0.27)], [0.07, 0.062, 0.055, 0.04, 0.042], sub=2))
    P.append(blob(f'foot{s}', lambda x, y, z, s=s: (s * 0.13 + x * 0.05, B + 0.015 + y * 0.02 + np.maximum(0, z) * -0.006, 0.3 + z * 0.07), 10))
    for k in range(4):
        a = (k - 1.5) * 0.28; x0 = s * 0.13 + math.sin(a) * 0.03
        P.append(skin_tube(f'toe{s}{k}', [(x0, B + 0.02, 0.33), (x0 + math.sin(a) * 0.05, B + 0.02, 0.33 + math.cos(a) * 0.06), (x0 + math.sin(a) * 0.08, B, 0.34 + math.cos(a) * 0.1), (x0 + math.sin(a) * 0.09, B - 0.04, 0.35 + math.cos(a) * 0.11)], [0.014, 0.012, 0.01, 0.007], sub=1))
# the arms: shoulder, round the outside of the knee, the forearm across the shins, the fingers knit
for s in (-1, 1):
    P.append(skin_tube(f'arm{s}', [(s * 0.15, B + 0.42, 0.04), (s * 0.21, B + 0.33, 0.06), (s * 0.23, B + 0.2, 0.12), (s * 0.215, B + 0.12, 0.25), (s * 0.15, B + 0.1, 0.34), (s * 0.04, B + 0.13, 0.36)], [0.045, 0.034, 0.03, 0.026, 0.024, 0.024], sub=2))
    P.append(blob(f'hand{s}', lambda x, y, z, s=s: (s * 0.03 + x * 0.03, B + 0.14 + y * 0.035, 0.362 + z * 0.014), 8))
    for k in range(4):
        y = B + 0.105 + k * 0.022
        P.append(skin_tube(f'fing{s}{k}', [(s * 0.02, y + 0.008, 0.37), (-s * 0.03, y + 0.004, 0.378), (-s * 0.075, y - 0.004, 0.36), (-s * 0.095, y - 0.014, 0.33)], [0.0095, 0.009, 0.008, 0.006], sub=1))
# the neck stooped forward
P.append(skin_tube('neck', [(0, B + 0.34, 0.03), (0, B + 0.46, 0.09), (0, B + 0.56, 0.135)], [0.07, 0.054, 0.056], sub=2))
# the head, turned right round on the neck, tipped over and up: it stares back over the shell
HM = M(T(0, B + 0.53, 0.125), RY(-math.pi * 0.8), RZ(-0.3), RX(-0.42))
HX, HY, HZ = 0.145, 0.09, 0.145
def head_fn(x, y, z):
    dent = 0
    for sx in (-1, 1):
        dx, dy, dz = x - sx * 0.4, y - 0.25, z - 0.88
        dent = dent + np.exp(-(dx * dx + dy * dy * 1.6 + dz * dz) / 0.03) * 0.22
    brow = np.maximum(0, z) * np.exp(-((y - 0.55) ** 2) / 0.02) * 0.08
    lo = np.maximum(0, -y); w = wob(x, y, z, 4) * 0.025
    k = 1 - dent + brow + w
    return x * (HX + lo * 0.02) * k, 0.09 + y * HY * np.where(y > 0, 1, 1.15) * (1 + brow * 0.5), z * HZ * np.where(z > 0, 1.05, 0.95) * k - lo * 0.02
hd = [blob('head', head_fn, 22)]
# the snapped stump of the beak
hd.append(blob('stump', lambda x, y, z: (x * 0.05 * (1 - (z + 1) / 2 * 0.3), 0.07 + y * 0.03 * (1 - (z + 1) / 2 * 0.2), 0.12 + (z + 1) / 2 * 0.05), 10))
# the dish's rim in the crown
hd.append(lathe('dishrim', [(0.06, 0.0), (0.075, 0.0), (0.09, 0.012), (0.094, 0.028), (0.086, 0.034), (0.07, 0.024), (0.06, 0.018)], 32, m=T(0, 0.165, -0.01)))
# the carved hair: thick worn locks from the dish's rim down the back and sides of the skull
rng = random.Random(37881)
for k in range(20):
    a = k / 20 * math.pi * 2; cs, sn = math.cos(a), math.sin(a)
    if sn > 0.45: continue
    L = 0.02 + rng.random() * 0.03; pts = []
    for yn in (0.92, 0.6, 0.15, -0.3):
        r = math.sqrt(max(0.05, 1 - yn * yn)); pts.append((cs * HX * r, 0.09 + yn * HY, sn * HZ * r - 0.01))
    pts.append((cs * HX, 0.09 - HY * 0.6 - L, sn * HZ - 0.01))
    hd.append(skin_tube(f'lock{k}', pts, [0.013, 0.016, 0.017, 0.013, 0.006], sub=1))
for o in hd: xform(o, HM)
P += hd
fig = join(P, 'figure')
xform(fig, SCALE)
remesh(fig, 0.0042)
relax(fig, 0.5, 2)
# weathering: pitted, eroded granite; the sockets and the mouth cut deep into the reversed head
displace(fig, lambda g, n: nz(g, 40, 3, 3) * 0.004 + nz(g, 160, 4) * 0.0012 - smooth(0.1, 0.03, cells(g, 60, 5)[0]) * 0.002)
HMS = M(SCALE, HM)
for sx in (-1, 1):
    boolean(fig, ellipsoid('socket', tuple((HMS @ np.array([sx * 0.056, 0.115, 0.118, 1]))[:3]), (0.038 * 1.22, 0.031 * 1.22, 0.05 * 1.22), M(np.c_[np.r_[HMS[:3, :3] / 1.22, [[0, 0, 0]]], [0, 0, 0, 1]]), 10))
mouth_c = tuple((HMS @ np.array([0, 0.035, 0.125, 1]))[:3])
boolean(fig, ellipsoid('mouth', mouth_c, (0.078 * 1.22, 0.026 * 1.22, 0.04 * 1.22), M(np.c_[np.r_[HMS[:3, :3] / 1.22, [[0, 0, 0]]], [0, 0, 0, 1]]), 12))
boolean(fig, cyl('dishcut', tuple((HMS @ np.array([0, 0.2, -0.01, 1]))[:3]), 0.068 * 1.22, 0.07, 32, m=M(np.c_[np.r_[HMS[:3, :3] / 1.22, [[0, 0, 0]]], [0, 0, 0, 1]])))
decimate(fig, 22000)
shade(fig)

stone = join([fig, s1, s2], 'stone')
cav = None
def stone_col(g, n):
    cv = cavity(stone, 3)
    base = hexmix(0x948f84, 0xbcb7ab, smooth(-0.5, 0.5, nz(g, 18, 6, 3)))
    f1, f2 = cells(g, 260, 7)
    base = base + (C(0x2a2826) - base) * (smooth(0.14, 0.05, f1) * 0.8)[:, None]                 # granite speckle, dark
    base = base + (C(0xf4f2ec) - base) * (smooth(0.1, 0.04, cells(g, 230, 8)[0]) * 0.6)[:, None]  # and pale
    streak = smooth(0.15, 0.55, nz(g * [6, 0.4, 6], 30, 9, 2)) * smooth(0.0, -0.6, n[:, 1] - 0.2)
    base = base + (C(0x56564c) - base) * (streak * 0.55)[:, None]                                 # rain streaks down the sides
    hol = smooth(0.0005, 0.003, cv)
    up = smooth(-0.2, 0.5, n[:, 1])
    moss = np.clip(hol * 1.2 + smooth(0.35, 0.6, nz(g, 14, 10, 2)) * smooth(0.3, 0.0, g[:, 1]) * 0.8, 0, 1) * smooth(0.25, 0.45, nz(g, 50, 11) + 0.5)
    mc = hexmix(0x3a5a22, 0x6a8a34, smooth(-0.5, 0.5, nz(g, 120, 12)))
    base = base + (mc - base) * (moss * 0.9)[:, None]
    lich = smooth(0.3, 0.5, nz(g, 20, 13, 2)) * up * smooth(-0.002, -0.0005, -cv) * smooth(0.25, 0.4, g[:, 1])
    base = base + (C(0xd8d498) - base) * (lich * 0.75)[:, None]
    base = base + (C(0x9aa070) - base) * (smooth(0.55, 0.7, nz(g, 70, 14)) * up * 0.4)[:, None]  # grey-green lichen
    return base
paint(stone, stone_col, edge=0xe8e4d8)
give(stone, M_STONE)

# ------------------------------------------------------------------ the mortar collar, squeezed out and dripping
mort = []
ring = []
for i in range(57):
    a = i / 56 * math.pi * 2
    r = 0.06 + 0.006 * math.sin(i * 1.7) * math.cos(i * 0.6)
    ring.append((math.cos(a) * r, B + 0.515 + math.sin(a + 0.6) * 0.016, 0.125 + math.sin(a) * r))
mort.append(sweep('mcol', None, lambda t: [(math.cos(b) * 0.013, math.sin(b) * 0.015) for b in np.linspace(0, 2 * math.pi, 10, endpoint=False)], path=ring, up=(0, 1, 0), caps=False))
for k in range(6):
    a = k * 1.05 + 0.4; x = math.cos(a) * 0.064; z = 0.125 + math.sin(a) * 0.064; y = B + 0.515 + math.sin(a + 0.6) * 0.016
    L = 0.03 + (k * 0.37 % 1) * 0.05
    mort.append(skin_tube(f'drip{k}', [(x, y, z), (x * 1.06, y - L * 0.5, z + (z - 0.125) * 0.06), (x * 1.05, y - L, z + (z - 0.125) * 0.05)], [0.01, 0.0075, 0.006], sub=1))
mo = join(mort, 'mortar')
xform(mo, SCALE)
remesh(mo, 0.003); relax(mo, 0.5, 1)
displace(mo, lambda g, n: nz(g, 120, 15) * 0.0015)
decimate(mo, 2500)
shade(mo)
paint(mo, lambda g, n: hexmix(0xe8e0c8, 0xfaf4e2, smooth(-0.5, 0.5, nz(g, 90, 16))) + (C(0x8a8670) - C(0xe8e0c8)) * (smooth(0.4, 0.7, nz(g, 200, 17)) * 0.3)[:, None])
give(mo, M_MORTAR)

# ------------------------------------------------------------------ the bib: a faded red cloth tied round the neck
bib_rows = []
for i in range(14):
    t = i / 13
    yc = B + 0.445 - t * 0.2; zc = 0.15 + t * 0.065
    w = 0.08 - t * 0.02 - 0.05 * t ** 3
    row = []
    for j in range(11):
        u = j / 10 * 2 - 1
        fold = math.sin(u * 4.5 + t * 1.5) * 0.006 * t
        row.append((u * w, yc - abs(u) ** 2 * 0.015 * t, zc + fold - abs(u) * 0.02 * (1 - t)))
    bib_rows.append(row)
bib = grid_mesh('bib', bib_rows)
solidify(bib, 0.004, 0.0)
tie = []
for i in range(41):
    a = i / 40 * math.pi * 2
    tie.append((math.cos(a) * 0.058, B + 0.445 + math.sin(a) * 0.012, 0.09 + math.sin(a) * 0.058))
tie_o = sweep('tie', None, lambda t: [(math.cos(b) * 0.006, math.sin(b) * 0.006) for b in np.linspace(0, 2 * math.pi, 8, endpoint=False)], path=tie, up=(0, 1, 0), caps=False)
cloth = join([bib, tie_o], 'cloth')
xform(cloth, SCALE)
shade(cloth)
paint(cloth, lambda g, n: hexmix(0x7a3028, 0x9a4436, smooth(-0.5, 0.5, nz(g, 60, 18))) + (C(0xb88a78) - C(0x7a3028)) * (smooth(0.1, 0.6, nz(g * [1, 3, 1], 40, 19)) * 0.45)[:, None] + (C(0x3a2a20) - C(0x7a3028)) * (smooth(0.4, 0.7, nz(g, 120, 26)) * 0.3)[:, None])
give(cloth, M_CLOTH)

# ------------------------------------------------------------------ the straw rope round its middle, hugging the stone
dirs = []
NR = 72
for i in range(NR):
    a = i / NR * math.pi * 2
    dirs.append((math.cos(a), 0.0, math.sin(a)))
rope_y = B + (0.28 - B) * 1.22 + B * 0.0
cen = (0.0, B + 0.28 * 1.22 - 0.0, -0.02)
cen = tuple((SCALE @ np.array([0, B + 0.28, -0.02, 1]))[:3])
dist = raycast_out(stone, cen, dirs)
dist = np.where(np.isnan(dist), np.nanmean(dist), dist)
pts = []
for i in range(NR + 1):
    k = i % NR
    a = k / NR * math.pi * 2
    r = dist[k] + 0.012
    pts.append((cen[0] + math.cos(a) * r, cen[1] + math.sin(a * 2) * 0.008, cen[2] + math.sin(a) * r))
strands = []
for st in range(2):
    ph0 = st * math.pi
    def prof(t, ph0=ph0):
        a = t * 64 * math.pi * 2 / 2 + ph0
        ox, oy = math.cos(a) * 0.0065, math.sin(a) * 0.0065
        return [(ox + math.cos(b) * 0.0085, oy + math.sin(b) * 0.0085) for b in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
    strands.append(sweep(f'strand{st}', None, prof, path=[np.array(p) for p in catmull(pts, 240)[0]], up=(0, 1, 0), caps=False))
rope = join(strands, 'rope')
shade(rope)
paint(rope, lambda g, n: hexmix(0xa8905a, 0xd0b878, smooth(-0.5, 0.5, nz(g * [3, 1, 3], 200, 20))))
give(rope, M_STRAW)
# the folded paper streamers (shide) hanging off the rope at the front
paper = []
for a in (0.75, 1.57, 2.4):
    k = int(round(a / (math.pi * 2) * NR)) % NR
    x = cen[0] + math.cos(a) * (dist[k] + 0.02); z = cen[2] + math.sin(a) * (dist[k] + 0.02)
    tx, tz = -math.sin(a), math.cos(a)
    rows = []
    for j in range(6):
        o = (1 if j % 2 else -1) * 0.018
        yy = cen[1] - 0.01 - j * 0.05
        row = [(x + tx * o + math.cos(a) * 0.005 * j + tx * u, yy, z + tz * o + math.sin(a) * 0.005 * j + tz * u) for u in (-0.015, 0.015)]
        rows.append(row)
    w = grid_mesh(f'shide{a}', rows)
    solidify(w, 0.0016, 0.0)
    paper.append(w)
pp = join(paper, 'paper')
shade(pp, sharp=math.radians(30))
paint(pp, lambda g, n: hexmix(0xe8e4d4, 0xfaf8f0, smooth(-0.5, 0.5, nz(g, 200, 21))) + (C(0xa89a70) - C(0xe8e4d4)) * (smooth(0.0, -0.1, g[:, 1] - cen[1] + 0.2) * 0.3)[:, None])
give(pp, M_PAPER)

# ------------------------------------------------------------------ rainwater standing in the dish
wat = cyl('water', (0, 0.176, -0.01), 0.066, 0.004, 32)
xform(wat, HMS)
shade(wat)
paint(wat, lambda g, n: hexmix(0x2e4a44, 0x4a6a5e, smooth(-0.5, 0.5, nz(g, 60, 22))))
give(wat, M_WATER)

# moss cushions packed in at the knees, in the crook of the arms and round the shell's foot
mosses = []
for (x, y, z, r) in [(0.2, B + 0.01, 0.22, 0.045), (-0.2, B + 0.01, 0.22, 0.045), (0.12, B + 0.005, -0.18, 0.05), (-0.12, B + 0.005, -0.18, 0.05), (0.19, B + 0.16, -0.06, 0.04), (-0.19, B + 0.16, -0.06, 0.04)]:
    q = (SCALE @ np.array([x, y, z, 1]))[:3]
    rng = random.Random(int(x * 1000 + z * 7000))
    for j in range(5):                                 # a cushion is a clump of small domes run together
        dx, dz, rr = rng.uniform(-0.6, 0.6) * r, rng.uniform(-0.6, 0.6) * r, r * rng.uniform(0.35, 0.6)
        mosses.append(blob('moss', lambda X, Y, Z, rr=rr: (X * rr, np.maximum(Y, -0.3) * rr * 0.55, Z * rr), 6))
        xform(mosses[-1], T(q[0] + dx, q[1] - 0.004, q[2] + dz))
ms = join(mosses, 'moss')
remesh(ms, 0.0035); displace(ms, lambda g, n: nz(g, 260, 23) * 0.0035 + nz(g, 700, 24) * 0.0012); decimate(ms, 2500)
shade(ms)
paint(ms, lambda g, n: hexmix(0x2e4a1c, 0x5e8a2e, smooth(-0.6, 0.6, nz(g, 300, 25))))
give(ms, M_MOSS)

main = join([stone, mo, cloth, rope, pp, wat, ms], 'main')
lo, hi = bounds([main])
xform(main, T(0, -lo[1], 0))
finish([main], 1024, 512, 'kappa_statue', jpeg=True)
