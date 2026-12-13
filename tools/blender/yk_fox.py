"""
THE FOX WEDDING (yk_hito.ts, buildFox): the props the procession wears and carries; the people are HumanRig.
  'mask'    the fox half-mask in the mask group's frame (foxMask: the face toward +z): a shell of lacquered
            papier-mache over brow and eyes, crazed and yellowed, chipped to the paper at its edges; a long
            snout bent off to one side with a black lacquer nose, vermilion lips and a row of needle teeth in
            a dark gum; slanted eye slits rimmed in gold with a fox's wet amber eye behind each; a crack from
            the brow down through one eye; a chip broken out under the other with orange fur in the hole;
            painted flames and whisker sweeps; tall ears; the jewel on the brow; red cords to the nape
  'tailW0..2','tailO'  a fox's brush in the hips frame along foxTail's curve (k), white (the bride) or red
  'wagasa'  the red janome umbrella in the hand frame: oiled paper pleated between 24 ribs, the white ring,
            stays and runner, lacquer cap, a bamboo shaft lashed with cord; damp-stained, mended once
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from ykit import *

reset(20); mats(globals())
M_GOFUN = material('fx_gofun', grain=(500, 0.05), ao=(0.006, 0.5), wear=(0.52, 0.58, 0.8), cav=0.06, surf='ceramic')
M_FUR = material('fx_fur', grain=(900, 0.18), ao=(0.012, 0.6), fleck=(700, 0.78, 0.3, 0xffffff), surf='cloth', streak=('z', 30, 1400, 0.2))
M_GOLD = material('fx_gold', grain=(600, 0.08), ao=(0.004, 0.4), wear=(0.52, 0.6, 0.4), surf='steel')
TAU = 2 * math.pi
rng = random.Random(3)
OUT = []

# --------------------------------------------------------------------------- the mask
EYE = [(-0.042, 0.04, -0.35), (0.042, 0.04, 0.35)]
def shell_z(x, y):
    return 0.04 - 3.3 * x * x - 0.7 * (y - 0.035) ** 2 + 0.006 * np.exp(-((y - 0.08) / 0.025) ** 2) * np.exp(-(x / 0.05) ** 2)
def in_eye(x, y, grow=0.0):
    for ex, ey, a in EYE:
        dx, dy = x - ex, y - ey
        u = dx * math.cos(a) + dy * math.sin(a); v = -dx * math.sin(a) + dy * math.cos(a)
        if (u / (0.025 + grow)) ** 2 + (v / (0.0105 + grow)) ** 2 < 1: return True
    return False
NU, NV = 46, 36
rows = []
for j in range(NV + 1):
    y = -0.04 + j / NV * 0.15
    row = []
    for i in range(NU + 1):
        x = (i / NU - 0.5) * 0.19
        # the outline: narrower at the top, cut up under the cheeks at the bottom
        row.append((x, y, float(shell_z(x, y))))
    rows.append(row)
sh = grid_mesh('shell', rows)
bm = bmesh.new(); bm.from_mesh(sh.data)
dead = []
for f in bm.faces:
    c = f.calc_center_median(); x, y = c.x, c.z
    r = abs(x) / 0.095
    top = 0.11 - 0.04 * r * r
    bot = -0.035 + 0.03 * (1 - r) ** 2 + 0.02 * r
    if y > top or y < bot or in_eye(x, y): dead.append(f)
bmesh.ops.delete(bm, geom=dead, context='FACES')
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
bm.to_mesh(sh.data); bm.free()
if get_nor(sh)[:, 2].mean() < 0: flip(sh)
displace(sh, lambda g, n: nz(g, 200, 1) * 0.0005)
solidify(sh, 0.0045, -1.0)
# the snout: far too long, bent down and off to one side at the end
def sn(t):
    return np.array([t * t * 0.03, -0.006 - t * 0.03 - t * t * 0.03, 0.02 + t * 0.17])
sn_rows = []
for i in range(31):
    t = i / 30
    c = sn(t); d = sn(min(1, t + 0.02)) - sn(max(0, t - 0.02)); d /= np.linalg.norm(d)
    side = np.cross([0, 1, 0], d); side /= np.linalg.norm(side); up = np.cross(d, side)
    rw, rh = 0.042 * (1 - t * 0.64), 0.031 * (1 - t * 0.6)
    ring = []
    for k in range(16):
        a = k / 16 * TAU
        ca, sa = math.cos(a), math.sin(a)
        bulge = 1 + (0.25 * max(0, sa) * (1 - t))
        ring.append(tuple(c + side * ca * rw + up * sa * rh * bulge - up * 0.004 * (sa < -0.2)))
    sn_rows.append(ring)
snout = grid_mesh('snout', sn_rows, close_u=True, cap=True)
recalc(snout)
mask_parts = [sh, snout]
def mask_col(g, n):
    x, y, z = g[:, 0], g[:, 1], g[:, 2]
    c = hexmix(0xf2ecdc, 0xfffcf4, smooth(-0.5, 0.5, nz(g, 80, 10)))
    c = c + (C(0xd8c8a0) - c) * (smooth(0.2, 0.7, nz(g, 30, 11)) * 0.4)[:, None]              # yellowed
    f1, f2 = cells(g, 260, 12)
    c = c + (C(0x8a7a5a) - c) * (smooth(0.03, 0.0, f2 - f1) * 0.45)[:, None]                   # crazing
    # painted vermilion flames over the brow, whisker sweeps over the cheeks
    for s in (-1, 1):
        bx = s * (0.012 + (y - 0.075) / 0.025 * 0.018)
        fl = np.exp(-((x - s * (0.016 + np.clip((y - 0.068) / 0.03, 0, 1) * 0.05)) / 0.011) ** 2) * smooth(0.062, 0.072, y) * smooth(0.112, 0.1, y)
        for k in range(3):
            yy = 0.006 - k * 0.009 + (np.abs(x) - 0.03) * (0.15 + k * 0.08)
            wk = np.exp(-((y - yy) / 0.0036) ** 2) * smooth(0.022, 0.032, np.abs(x)) * smooth(0.095, 0.075, np.abs(x)) * (np.sign(x) == s)
            fl = np.maximum(fl, wk)
        c = c + (C(0xb81c12) - c) * (smooth(0.15, 0.6, fl) * 0.95)[:, None]
    # black lines round the eye slits, gold beyond them
    for ex, ey, a in EYE:
        dx, dy = x - ex, y - ey
        u = dx * math.cos(a) + dy * math.sin(a); v = -dx * math.sin(a) + dy * math.cos(a)
        e = np.sqrt((u / 0.025) ** 2 + (v / 0.0105) ** 2)
        c = c + (C(0x0c0a0a) - c) * (smooth(1.4, 1.15, e) * 0.95)[:, None]
        c = c + (C(0xd0a030) - c) * (smooth(1.4, 1.5, e) * smooth(2.0, 1.75, e) * 0.95)[:, None]
    # the snout: vermilion lips down both sides, the inside of the mouth line black
    on_sn = smooth(0.03, 0.05, z) * smooth(-0.004, -0.014, y - 0.0)
    lip = np.exp(-((y - (-0.012 - (z - 0.02) * 0.25 - ((z - 0.02) / 0.17) ** 2 * 0.03)) / 0.004) ** 2) * smooth(0.03, 0.06, z)
    c = c + (C(0xa81810) - c) * (smooth(0.2, 0.7, lip) * 0.95)[:, None]
    # grime in the hollows, soot on the brow from lamps
    return c
for o in mask_parts:
    hard(o, M_GOFUN, mask_col, edge=lambda g, n: hexmix(0x9a7a50, 0xb8946a, smooth(-0.5, 0.5, nz(g, 300, 13))))
OUT_MASK = list(mask_parts)
# the nose
ns = ellipsoid('nose', tuple(sn(1) + [0, -0.003, 0.006]), (0.014, 0.011, 0.012), None, 6)
OUT_MASK.append(hard(ns, M_LACQ, lambda g, n: hexmix(0x080606, 0x2a2420, smooth(0.2, 0.9, n[:, 1]))))
# the mouth: a dark gum along each side of the snout's underside, needle teeth hanging from it
for s in (-1, 1):
    pts = []
    for t in np.linspace(0.15, 0.93, 12):
        c = sn(t); pts.append((c[0] + s * 0.034 * (1 - t * 0.66), c[1] - 0.02 * (1 - t * 0.5), c[2]))
    OUT_MASK.append(gum(f'mgum{s}', pts, (0.004, 0.003)))
    OUT_MASK.append(teeth_row(f'mteeth{s}', lambda t, s=s: tuple(np.array(pts[0]) + (np.array(pts[-1]) - np.array(pts[0])) * t + np.array([0, -0.002, 0])), 11, (s * 0.15, -1, 0.1), 0.012, 0.0024, 40 + s, long=1.4))
# the fox's eyes behind the slits: wet amber, slit pupils, looking out
for ex, ey, a in EYE:
    OUT_MASK.append(eyeball(f'feye{ex}', (ex, ey, float(shell_z(ex, ey)) - 0.016), 0.014, (ex * 0.6, 0.05, 1.0), iris=0xe8a020, iris2=0x8a4a08, pupil='slit', side=(1, 0, 0), white=0xd8b060, veins=0.2, res=4, ir=0.85))
# the crack: brow down through the left eye to the cheek, a dark line with lifted edges
crk = [(-0.03, 0.1), (-0.036, 0.075), (-0.03, 0.055), (-0.046, 0.03), (-0.04, 0.008), (-0.058, -0.012)]
OUT_MASK.append(hard(sweep('crack', [(x, y, float(shell_z(x, y)) + 0.0006) for x, y in crk], lambda t: [(math.cos(q) * 0.0016 * (1 - 0.6 * t), math.sin(q) * 0.0007) for q in np.linspace(0, TAU, 4, endpoint=False)], n=24, up=(0, 0, 1)), M_LACQ, lambda g, n: C(0x1a1010, len(g))))
# the chip under the right eye: a pit with orange fur in it
cx_, cy_ = 0.046, 0.012
pit = ellipsoid('pit', (cx_, cy_, float(shell_z(cx_, cy_)) - 0.001), (0.016, 0.012, 0.004), None, 6)
OUT_MASK.append(hard(pit, M_FUR, lambda g, n: hexmix(0x8a3a10, 0xc86a28, smooth(-0.5, 0.5, nz(g, 900, 20)))))
fur = []
for k in range(14):
    a = k / 14 * TAU + rng.uniform(-0.2, 0.2); r0 = rng.uniform(0.002, 0.009)
    b = (cx_ + math.cos(a) * r0, cy_ + math.sin(a) * r0 * 0.7, float(shell_z(cx_, cy_)) + 0.001)
    fur.append(sweep(f'fur{k}', [b, (b[0] + math.cos(a) * 0.004, b[1] + math.sin(a) * 0.003 - 0.002, b[2] + 0.004), (b[0] + math.cos(a) * 0.008, b[1] - 0.005, b[2] + 0.005)], lambda t: [(math.cos(q) * 0.0009 * (1 - t), math.sin(q) * 0.0009 * (1 - t)) for q in np.linspace(0, TAU, 3, endpoint=False)], n=4))
OUT_MASK.append(hard(join(fur, 'furs'), M_FUR, lambda g, n: hexmix(0xb85a1c, 0xe8964a, smooth(-0.5, 0.5, nz(g, 900, 21)))))
# the ears: tall curved blades of lacquered paper, vermilion inside, a black tip
for s in (-1, 1):
    rows = []
    for i in range(13):
        t = i / 12
        c = np.array([s * (0.05 + t * 0.03), 0.09 + t * 0.125, -0.01 - t * t * 0.03])
        w = 0.034 * (1 - t * 0.92) + 0.002
        ring = []
        for k in range(10):
            a = k / 10 * TAU
            # a blade: wide across (z) and thin (x), cupped toward the front
            ring.append(tuple(c + np.array([s * math.sin(a) * 0.006 * (1 - t * 0.5) - s * 0.006 * math.cos(a) ** 2, 0, math.cos(a) * w])))
        rows.append(ring)
    ear = grid_mesh(f'ear{s}', rows, close_u=True, cap=True); recalc(ear)
    def ecol(g, n, s=s):
        t = np.clip((g[:, 1] - 0.09) / 0.125, 0, 1)
        c = hexmix(0xf4eee0, 0xfffaf0, smooth(-0.5, 0.5, nz(g, 200, 30)))
        inner = smooth(0.2, 0.7, -n[:, 0] * s) * smooth(0.0, 0.15, t)
        c = c + (C(0xc02418) - c) * (inner * 0.9)[:, None]
        return c + (C(0x0c0a08) - c) * smooth(0.72, 0.8, t)[:, None]
    OUT_MASK.append(hard(ear, M_GOFUN, ecol, edge=lambda g, n: C(0x8a6a44, len(g))))
# the hoju jewel on the brow: a gilt flame-drop on a little lotus seat
jw = lathe('jewel', [(0.0001, 0), (0.01, 0.003), (0.012, 0.01), (0.011, 0.018), (0.007, 0.026), (0.002, 0.034), (0.0001, 0.038)], 14, M(T(0, 0.064, 0.042), RX(-0.35)))
OUT_MASK.append(hard(jw, M_GOLD, lambda g, n: hexmix(0x9a6a18, 0xf0c858, smooth(-0.2, 0.8, n[:, 1] + nz(g, 400, 31) * 0.3)), edge=lambda g, n: C(0xfff0b0, len(g))))
# the cords back to the nape, knotted
for s in (-1, 1):
    OUT_MASK.append(rope(f'cord{s}', [(s * 0.088, 0.03, -0.012), (s * 0.1, 0.022, -0.08), (s * 0.06, 0.012, -0.15), (s * 0.01, 0.004, -0.172)], 0.0034, 2, 900, n=24, col=(0x8a1410, 0xc8301e), mat=M_CLOTH))
kn = ellipsoid('knot', (0, 0.004, -0.172), (0.011, 0.009, 0.008), None, 4)
OUT_MASK.append(hard(kn, M_CLOTH, lambda g, n: hexmix(0x7a1210, 0xb82a1c, smooth(-0.5, 0.5, nz(g, 400, 32)))))
OUT.append(join(OUT_MASK, 'mask'))

# --------------------------------------------------------------------------- the tails (hips frame)
def tail(name, k, base, tipc):
    sw = (k - 1) * 0.35
    def c(t):
        return np.array([math.sin(sw) * t * 0.4 + math.sin(t * 3 + k) * 0.05, -0.1 - t * 0.75 + t * t * 0.45, -0.08 - t * 0.6])
    def R(t):
        return 0.03 + math.sin(min(1, t * 1.15) * math.pi) * 0.072
    pts = [tuple(c(t)) for t in np.linspace(0, 1, 9)]
    core = skin_tube(name + 'c', pts, [R(t) * 0.9 for t in np.linspace(0, 1, 9)], sub=2)
    tufts = []
    r = random.Random(k * 11 + 5)
    for i in range(70):
        t = 0.06 + r.random() * 0.94
        p = c(t); d = c(min(1, t + 0.02)) - c(max(0, t - 0.02)); d /= np.linalg.norm(d)
        side = np.cross(d, [0, 1, 0]); side /= np.linalg.norm(side); up = np.cross(side, d)
        a = r.uniform(0, TAU); o = side * math.cos(a) + up * math.sin(a)
        rr = R(t) * 0.82; L = 0.035 + R(t) * 0.5
        b = p + o * rr
        e = b + o * L * 0.45 + d * L * 0.9
        m = b + o * L * 0.35 + d * L * 0.4
        w0 = 0.012 + R(t) * 0.12
        tufts.append(sweep(f'{name}t{i}', [tuple(b), tuple(m), tuple(e)], lambda tt, w0=w0: [(math.cos(q) * w0 * (1 - tt) ** 1.4, math.sin(q) * w0 * 0.55 * (1 - tt) ** 1.4) for q in np.linspace(0, TAU, 5, endpoint=False)], n=5))
    ob = fuse([core] + tufts, name, 0.007, 2200, 1)
    displace(ob, lambda g, n: nz(g, 60, k) * 0.003)
    relax(ob, 0.5, 2)
    tip_t = lambda g: nearest_param(g, [tuple(c(t)) for t in np.linspace(0, 1, 40)])
    def col(g, n):
        tt = tip_t(g)
        cc = hexmix(base[0], base[1], smooth(-0.6, 0.6, nz(g, 120, 40 + k)) * 0.7 + 0.3 * smooth(-0.4, 0.8, n[:, 1]))
        cc = cc + (C(base[2]) - cc) * (smooth(0.5, -0.3, n[:, 1]) * 0.35)[:, None]
        return cc + (C(tipc) - cc) * smooth(0.74, 0.86, tt)[:, None]
    return hard(ob, M_FUR, col)
for k in range(3):
    OUT.append(tail(f'tailW{k}', k, (0xe8e2d4, 0xfffcf6, 0xb8b0a0), 0xffffff))
OUT.append(tail('tailO', 1, (0xb85a1c, 0xe8923e, 0x6a2a0a), 0xfcfaf2))

# --------------------------------------------------------------------------- the wagasa (hand frame)
W = []
RR, N, TOP, RIM = 0.64, 24, 1.32, 1.04
def cpt(a, f, sag=0.0):
    r = RR * f; y = TOP - (TOP - RIM) * f ** 1.3 - sag
    return (math.cos(a) * r, y, math.sin(a) * r)
rows = []
NF = 14
for j in range(NF + 1):
    f = 0.06 + 0.94 * j / NF
    ring = []
    for k in range(N * 4):
        a = k / (N * 4) * TAU
        ph_ = (k % 4) / 4
        sag = 0.02 * math.sin(math.pi * ph_) * math.sin(f * math.pi) ** 0.7
        ring.append(cpt(a, f, sag))
    rows.append(ring)
can = grid_mesh('canopy', rows, close_u=True)
if get_nor(can)[:, 1].mean() < 0: flip(can)
# a tear mended with a paper patch, damp tide lines, the white janome ring
def can_col(g, n):
    r = np.hypot(g[:, 0], g[:, 2]) / RR
    c = hexmix(0xa01e14, 0xcc2c1c, smooth(-0.5, 0.5, nz(g, 18, 50)))
    c = c + (C(0xf0e6d0) - c) * (smooth(0.6, 0.62, r) * smooth(0.74, 0.72, r))[:, None]
    c = c + (C(0x3a0c08) - c) * smooth(0.14, 0.08, r)[:, None]
    for (sx, sz, rr) in [(0.3, 0.2, 0.12), (-0.25, -0.3, 0.09)]:
        d = np.hypot(g[:, 0] - sx, g[:, 2] - sz)
        c = c + (C(0x5a120c) - c) * (np.exp(-((d - rr) / 0.006) ** 2) * 0.5 + smooth(rr, rr * 0.5, d) * 0.15)[:, None]
    patch = (np.abs(g[:, 0] + 0.2) < 0.05) & (np.abs(g[:, 2] - 0.32) < 0.035)
    c = c + (C(0xc8604a) - c) * (patch * 0.6)[:, None]
    return c + (C(0x2a0806) - c) * (smooth(0.0, -0.6, n[:, 1]) * 0.35)[:, None]
W.append(hard(can, M_PAPER, can_col))
ribs = []
for k in range(N):
    a = k / N * TAU
    e = cpt(a, 1.0); m = cpt(a, 0.5, -0.004)
    ribs.append(sweep(f'rib{k}', [(0, TOP - 0.02, 0), m, (e[0] * 1.004, e[1] - 0.004, e[2] * 1.004)], lambda t: [(math.cos(q) * 0.0032, math.sin(q) * 0.0032) for q in np.linspace(0, TAU, 4, endpoint=False)], n=8))
    if k % 2 == 0:
        s_ = cpt(a, 0.42, 0.02)
        ribs.append(sweep(f'stay{k}', [(0, 0.9, 0), (s_[0] * 0.5, (0.9 + s_[1]) / 2 - 0.01, s_[2] * 0.5), s_], lambda t: [(math.cos(q) * 0.0026, math.sin(q) * 0.0026) for q in np.linspace(0, TAU, 4, endpoint=False)], n=6))
W.append(hard(join(ribs, 'ribs'), M_BAMBOO, lambda g, n: hexmix(0x5a3a1c, 0x8a6434, smooth(-0.5, 0.5, nz(g, 300, 51)))))
W.append(bamboo('shaft', (0, -0.12, 0), (0, 1.3, 0), 0.013, 0.011, nodes=(0.18, 0.45, 0.72)))
W.append(coil('wrap', (0, -0.04, 0), (0, 1, 0), 0.16, 0.0148, 0.0028, 14, col=(0x2a1a10, 0x5a3a24)))
run = lathe('runner', [(0.012, 0.86), (0.03, 0.88), (0.034, 0.92), (0.024, 0.96), (0.013, 0.98)], 14)
W.append(hard(run, M_WOOD, lambda g, n: hexmix(0x4a3018, 0x7a5430, smooth(-0.5, 0.5, nz(g, 300, 52)))))
cp = lathe('cap', [(0.0001, TOP - 0.03), (0.042, TOP - 0.015), (0.036, TOP + 0.03), (0.012, TOP + 0.06), (0.0001, TOP + 0.072)], 16)
W.append(hard(cp, M_LACQ, lambda g, n: hexmix(0x0c0806, 0x3a1a10, smooth(0.3, 1.0, n[:, 1]))))
bd = cyl('band', (0, TOP - 0.035, 0), 0.03, 0.012, 16)
W.append(hard(bd, M_CLOTH, lambda g, n: C(0xc8281c, len(g))))
OUT.append(join(W, 'wagasa'))
finish(OUT, 1024, 384, 'yk_fox', spikes=0.6, angle=80, density={'mask': 3.2, 'wagasa': 0.6})
