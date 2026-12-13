"""
KISARAGI'S PEOPLE (yk_hito.ts): what the HumanRig inhabitants hang from and carry.
  'rope'    the tsurube-otoshi's (buildTsurube, body frame, before TS_S): a well rope of two strands of hemp
            twisted together, black with damp, from the leaves down to an iron bucket hook driven into the crown
            of the head, knotted three times above it, the scalp crusted dark round the iron; and its hair: a
            wet black mass from the crown over the whole skull and hanging far below the chin in long matted
            hanks, the face left bare between them, dead leaves, a maple leaf and twigs caught in it
  'shears'  the kuchisake-onna's tailor's shears (buildKuchi, the shears mesh frame): two long tapering blades
            with a ground bevel, crossing at a brass screw, a little open; bow handles of black lacquered iron,
            one round, one long; rust and old blood along the edges, a long black hair caught at the pivot
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from ykit import *

reset(20); mats(globals())
TAU = 2 * math.pi
rng = random.Random(21)
M_STEEL = material('h_steel', grain=(900, 0.06), ao=(0.003, 0.4), wear=(0.52, 0.58, 0.6), surf='steel')
M_LEAF = material('h_leaf', grain=(500, 0.12), ao=(0.004, 0.4), surf='paper')
M_BRASS = material('h_brass', grain=(600, 0.08), ao=(0.004, 0.4), wear=(0.52, 0.6, 0.4), surf='steel')
OUT = []

# --------------------------------------------------------------------------- the tsurube: rope, hook, hair
R = []
Y0, L = 1.27, 1.85
R.append(rope('hemp', [(0.0 + 0.004 * math.sin(t * 7), Y0 + t * L, -0.02 + 0.003 * math.cos(t * 5)) for t in np.linspace(0, 1, 14)], 0.0105, 2, 95, n=220, col=(0x2a241a, 0x4a4030)))
for k in range(3):
    kn = ellipsoid(f'knot{k}', (0, Y0 + 0.016 + k * 0.022, -0.02), (0.016, 0.012, 0.016), None, 5)
    displace(kn, lambda g, n, k=k: np.abs(np.sin(np.arctan2(g[:, 2] + 0.02, g[:, 0]) * 3 + g[:, 1] * 300)) * 0.003 + nz(g, 300, 30 + k) * 0.001)
    R.append(hard(kn, M_STRAW, lambda g, n: hexmix(0x221c14, 0x3e3426, smooth(-0.5, 0.5, nz(g, 400, 33)))))
# the iron hook: a forged shank with a ring at the top for the rope, bent and driven into the skull
ring_ = sweep('hring', None, lambda t: [(math.cos(q) * 0.0032, math.sin(q) * 0.0032) for q in np.linspace(0, TAU, 6, endpoint=False)],
              path=[(math.cos(a) * 0.009, Y0 + 0.004 + math.sin(a) * 0.009, -0.02) for a in np.linspace(0, TAU, 17)], up=(0, 0, 1))
R.append(hard(ring_, M_IRON, lambda g, n: hexmix(0x2a1a12, 0x5a3a24, smooth(-0.5, 0.5, nz(g, 600, 34)))))
shank = sweep('shank', [(0, Y0 - 0.005, -0.02), (0.004, Y0 - 0.025, -0.02), (0.014, Y0 - 0.045, -0.023), (0.02, Y0 - 0.068, -0.03)], lambda t: [(math.cos(q) * 0.0048 * (1 - 0.5 * t), math.sin(q) * 0.0048 * (1 - 0.5 * t)) for q in np.linspace(0, TAU, 6, endpoint=False)], n=12)
R.append(hard(shank, M_IRON, lambda g, n: hexmix(0x3a2214, 0x7a4a24, smooth(-0.3, 0.6, nz(g, 500, 35)))))
# the crust round the iron where it went in
cr = ellipsoid('crust', (0.012, Y0 - 0.052, -0.024), (0.024, 0.008, 0.024), None, 6)
displace(cr, lambda g, n: nz(g, 250, 36) * 0.003)
R.append(hard(cr, M_FLESH, lambda g, n: hexmix(0x2a0a08, 0x5a1a12, smooth(-0.5, 0.5, nz(g, 300, 37)))))
# the hair: hanks from the crown, over the skull (about 0.07 across and 0.1 deep), hanging far below the chin
H = []
LEAVES = []
HX, HZ, HTOP = 0.074, 0.09, 1.268       # the head box's half width, half depth and top (body frame)
def rim_r(sn_, cs_, o):
    """distance from the head's axis to its (rounded box) side along direction (sn, cs), plus o"""
    r = min(HX / max(abs(sn_), 1e-6), HZ / max(abs(cs_), 1e-6))
    return min(r, 1.12 * math.hypot(HX * sn_, HZ * cs_) / max(1e-6, math.hypot(sn_, cs_)) * 1.0) + o
for k in range(84):
    a = k / 84 * TAU + rng.uniform(-0.03, 0.03)
    sn_, cs_ = math.sin(a), math.cos(a)
    front = abs(math.atan2(sn_, cs_)) < 0.85
    def P(r, y):
        return (sn_ * r, y, -0.004 + cs_ * r)
    rr = rim_r(sn_, cs_, 0.0)
    jx, jz = rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03)
    if front:
        # a lank fringe over the brow; one in four hangs on down across the face
        Lh = 0.12 if k % 4 == 0 else 0.0
        pts = [P(0.008, HTOP + 0.006), P(rr * 0.5, HTOP + 0.009), P(rr + 0.006, HTOP + 0.002), P(rr + 0.009, HTOP - 0.04), P(rr + 0.011, HTOP - 0.07 - Lh)]
        w0 = rng.uniform(0.01, 0.016) if Lh == 0 else 0.004
    else:
        Lh = rng.uniform(0.2, 0.5)
        pts = [P(0.008, HTOP + 0.006), P(rr * 0.5, HTOP + 0.01), P(rr + 0.008, HTOP + 0.002), P(rr + 0.013, HTOP - 0.08), P(rr + 0.015, 1.1), P(rr + 0.016, 1.0),
               P(rr + 0.018, 1.0 - Lh * 0.5), P(rr + 0.02, 1.0 - Lh)]
        pts[-2] = (pts[-2][0] + jx, pts[-2][1], pts[-2][2] + jz); pts[-1] = (pts[-1][0] + jx * 1.8, pts[-1][1], pts[-1][2] + jz * 1.8)
        w0 = rng.uniform(0.016, 0.026)
    H.append(sweep(f'hank{k}', pts, lambda t, w0=w0: [(math.cos(q) * w0 * (0.35 + 0.65 * math.sin(min(1, t * 2.2) * math.pi * 0.5)) * (1 - 0.75 * t ** 2), math.sin(q) * 0.0034 * (1 - 0.6 * t)) for q in np.linspace(0, TAU, 6, endpoint=False)], n=16 if front else 22, up=(sn_, 0.3, cs_)))
    if not front and k % 6 == 1:
        LEAVES.append((pts[-2], a, 'maple' if k % 2 else 'dry'))
    if not front and k % 11 == 2:
        q = pts[4]
        H.append(sweep(f'twig{k}', [(q[0] - 0.02, q[1] + 0.006, q[2]), (q[0], q[1] - 0.004, q[2] + 0.004), (q[0] + 0.026, q[1] - 0.016, q[2] - 0.003)], lambda t: [(math.cos(q_) * 0.0018 * (1 - 0.5 * t), math.sin(q_) * 0.0018 * (1 - 0.5 * t)) for q_ in np.linspace(0, TAU, 4, endpoint=False)], n=6))
hair = join(H, 'hairm')
displace(hair, lambda g, n: nz(g, 300, 40) * 0.0012)
hard(hair, M_HAIR, lambda g, n: hexmix(0x050404, 0x1c1814, smooth(-0.5, 0.5, nz(g * [4, 0.6, 4], 200, 41)) * 0.6 + 0.4 * smooth(0.3, 1.0, n[:, 1])))
R.append(hair)
for i, (q, a, kind) in enumerate(LEAVES):
    # a leaf: a flat blade with a midrib, curled, caught flat against the hair
    nlob = 5 if kind == 'maple' else 1
    outline = []
    for j in range(40):
        t = j / 40 * TAU
        r = 0.016 * (0.55 + 0.45 * abs(math.cos(t * nlob / 2))) if kind == 'maple' else 0.014 * (0.6 + 0.4 * math.cos(t) ** 2) * (1 - 0.4 * (math.sin(t) < 0))
        outline.append((math.cos(t) * r, math.sin(t) * r * (1.0 if kind == 'maple' else 0.5)))
    rows = [[(0.0, 0.0, 0.0)] * 40, [(x * 0.5, 0.0015, y * 0.5) for x, y in outline], [(x, -0.001, y) for x, y in outline]]
    lf = grid_mesh(f'leaf{i}', rows, close_u=True)
    solidify(lf, 0.0008, 0.0)
    xform(lf, M(T(*q), RY(a), RX(1.2), RZ(rng.uniform(-0.6, 0.6))))
    col = (0x9a2a10, 0xd0501c) if kind == 'maple' else (0x5a3a1c, 0x8a6a3a)
    R.append(hard(lf, M_LEAF, lambda g, n, col=col: hexmix(col[0], col[1], smooth(-0.5, 0.5, nz(g, 300, 50 + i)))))
OUT.append(join(R, 'rope'))

# --------------------------------------------------------------------------- the shears (built in the code's frame, then turned half round)
S = []
for s in (-1, 1):
    # the blade: flat on its inside face, a ground bevel to the edge on the outside, tapering to a point
    rows = []
    for i in range(23):
        t = i / 22
        y = 0.02 - 0.29 * t
        w = 0.011 * (1 - t * 0.85) + 0.0016
        th = 0.0036 * (1 - t * 0.55)
        ring = [(s * w, y, 0.0), (s * w * 0.55, y, th), (-s * w * 0.3, y, th * 0.9), (-s * w * 0.45, y, th * 0.2), (-s * w * 0.45, y, 0.0), (s * w * 0.55, y, -0.0002)]
        rows.append([(p[0], p[1], p[2] - th * 0.5 + (0.0 if s > 0 else 0.0)) for p in ring])
    bl = grid_mesh(f'blade{s}', rows, close_u=True, cap=True); recalc(bl)
    xform(bl, M(RZ(s * 0.07), T(0, 0, s * 0.0022)))
    def bcol(g, n, s=s):
        c = hexmix(0xa8b0b8, 0xe0e6ec, smooth(-0.5, 0.5, nz(g, 300, 60 + s)) * 0.6 + 0.4 * smooth(0.0, 0.8, np.abs(n[:, 2])))
        edge = smooth(0.4, 0.1, np.abs(g[:, 0] - s * 0.0)) * 0
        rust = smooth(0.25, 0.6, nz(g, 120, 62 + s)) * smooth(-0.05, -0.2, g[:, 1])
        c = c + (C(0x7a3a1c) - c) * (rust * 0.6)[:, None]
        blood = smooth(0.2, 0.55, nz(g * [3, 0.4, 3], 90, 64 + s)) * smooth(0.0, -0.12, g[:, 1])
        return c + (C(0x4a0c0a) - c) * (blood * 0.75)[:, None]
    S.append(hard(bl, M_STEEL, bcol, sharp=0.6, edge=lambda g, n: C(0xf4f8fc, len(g))))
    # the shank up to the bow, and the bow: black lacquered iron, one round, one long
    sh_ = sweep(f'shank{s}', [(0, 0.016, s * 0.002), (s * 0.012, 0.05, s * 0.002), (s * 0.02, 0.07, s * 0.002)], lambda t: [(math.cos(q) * 0.0055, math.sin(q) * 0.0042) for q in np.linspace(0, TAU, 8, endpoint=False)], n=8)
    R0 = 0.026 if s > 0 else 0.022; ry = 1.0 if s > 0 else 1.5
    bow = sweep(f'bow{s}', None, lambda t: [(math.cos(q) * 0.0062, math.sin(q) * 0.0048) for q in np.linspace(0, TAU, 8, endpoint=False)],
                path=[(s * 0.03 + math.cos(a) * R0, 0.09 + math.sin(a) * R0 * ry, s * 0.002) for a in np.linspace(0, TAU, 33)], up=(0, 0, 1), caps=False)
    for o in (sh_, bow):
        S.append(hard(o, M_LACQ, lambda g, n: hexmix(0x080606, 0x2a2420, smooth(0.2, 0.9, n[:, 1] * 0.5 + 0.5)) + (C(0x6a4a30) - C(0x080606)) * (smooth(0.45, 0.7, nz(g, 200, 66)) * 0.5)[:, None], edge=lambda g, n: C(0x8a8a8a, len(g))))
# the brass screw at the pivot, and a long black hair wound round it
sc = cyl('screw', (0, 0, 0), 0.0085, 0.013, 16, RX(math.pi / 2), 0.0015)
S.append(hard(sc, M_BRASS, lambda g, n: hexmix(0x8a6420, 0xd8b050, smooth(0.0, 0.9, np.abs(n[:, 2])))))
slot = box('slot', (0, 0, 0.0068), (0.012, 0.0016, 0.002), None)
S.append(hard(slot, M_LACQ, lambda g, n: C(0x1a1208, len(g))))
hp = [(math.cos(a) * 0.0095, math.sin(a) * 0.0095, -0.004 + a * 0.0004) for a in np.linspace(0, TAU * 1.5, 30)] + [(0.004, -0.02 - k * 0.025, 0.0 + 0.004 * math.sin(k)) for k in range(1, 7)]
S.append(hard(sweep('hair', hp, lambda t: [(math.cos(q) * 0.0006, math.sin(q) * 0.0006) for q in np.linspace(0, TAU, 3, endpoint=False)], n=60), M_HAIR, lambda g, n: C(0x060505, len(g))))
shears = join(S, 'shears')
xform(shears, RZ(math.pi))
OUT.append(shears)
finish(OUT, 1024, 256, 'yk_hito', spikes=0.6, density={'shears': 2.0})
