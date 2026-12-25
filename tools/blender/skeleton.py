"""
REMAINS (src/content/furniture/b_survival.ts, 'skeleton'): furniture frame (tile centre x = z = 0, floor y = 0, the
wall it leans on at -z), one mesh 'main'.

Someone who sat down against the wall and did not get up, long enough ago that only the bones are left: a whole
adult skeleton at the HumanRig's proportions (about 1.72 tall standing), slumped. The pelvis sits on the floor, the
spine leans back against the wall, the skull has dropped forward and to one side, its jaw fallen open onto the
breastbone. One knee is still drawn up; the other leg has slid out and the boot fallen on its side. One arm lies
across the lap, the hand's small bones scattered over the thigh; the other hangs to the floor, palm up. Bone yellowed
and stained brown at every joint, darker where it has lain on the floor. What lasted: a red knit beanie, the boots,
the rotted remains of a canvas jacket crumpled behind the back and round the hips, the backpack slumped beside them,
an empty bottle; a dark stain dried into the floor under it all.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)
M_BONE = material('sk_bone', grain=(300, 0.1), ao=(0.012, 0.7), cav=0.12, surf='matte')
M_TOOTH = material('sk_tooth', grain=(600, 0.06), ao=(0.003, 0.5), surf='ceramic')
M_CLOTH = material('sk_cloth', grain=(500, 0.12), ao=(0.012, 0.7), surf='cloth', weave=(0.003, 0.12))
M_KNIT = material('sk_knit', grain=(600, 0.12), ao=(0.008, 0.6), surf='cloth', weave=(0.004, 0.25))
M_LEATH = material('sk_leather', grain=(400, 0.1), ao=(0.01, 0.65), wear=(0.5, 0.56, 0.5), cav=0.1, surf='leather')
M_GLASS = material('sk_glass', grain=(300, 0.04), ao=(0.006, 0.4), surf='glass', gloss=0.8)
M_STAIN = material('sk_stain', grain=(200, 0.08), ao=None, surf='matte')

A = np.asarray
def bone_col(g, n, seed=0):
    c = hexmix(0xc8b48a, 0xe4d8b8, smooth(-0.6, 0.6, nz(g, 40, seed + 1, 2)))
    c = c + (C(0x8a6a3e) - c) * (smooth(0.3, 0.75, nz(g, 70, seed + 2, 2) * 0.5 + 0.5) * 0.35)[:, None]   # brown stain
    c = c * (1 - 0.35 * smooth(0.06, 0.0, g[:, 1]))[:, None]                                                # floor-dark
    c = c + (C(0x6a7a4a) - c) * (smooth(0.88, 0.96, nz(g, 200, seed + 3) * 0.5 + 0.5) * 0.5)[:, None]      # a little mould
    return c

def long_bone(name, a, b, r, ends=(1.8, 1.6), seed=0):
    """a long bone from joint a to joint b: a waisted shaft, swollen at both ends"""
    a, b = A(a, float), A(b, float); r *= 1.3
    pts = [a + (b - a) * t for t in (0.0, 0.08, 0.2, 0.5, 0.8, 0.92, 1.0)]
    rr = [r * ends[0] * 0.8, r * ends[0], r * 1.15, r, r * 1.1, r * ends[1], r * ends[1] * 0.8]
    o = skin_tube(name, [tuple(p) for p in pts], rr, 1)
    displace(o, lambda g, n: nz(g, 250, seed) * 0.0008)
    return o

def end_knobs(name, at, axis, r, sep):
    """two condyles side by side across axis at a joint"""
    axis = A(axis, float); axis /= np.linalg.norm(axis)
    side = np.cross(axis, [0, 1, 0]); side = side / (np.linalg.norm(side) + 1e-9) if np.linalg.norm(side) > 1e-6 else A([1.0, 0, 0])
    return [ellipsoid(f'{name}{k}', tuple(A(at) + side * k * sep), (r, r, r), None, 6) for k in (-1, 1)]

parts = []
def add(o, col_seed=0, cap=1500):
    decimate(o, cap)
    shade(o)
    paint(o, lambda g, n: bone_col(g, n, col_seed))
    give(o, M_BONE)
    parts.append(o)
    return o

# ------------------------------------------------------------------ the spine and the frames that ride on it
SP = [A(p, float) for p in [(0, 0.15, -0.33), (0, 0.22, -0.345), (0, 0.33, -0.385), (0, 0.45, -0.42), (0.004, 0.56, -0.425), (0.012, 0.62, -0.405), (0.03, 0.665, -0.37)]]
spine_pts, _ = catmull(SP, 24)
verts = []
for i in range(1, 24):
    p = spine_pts[i]; t = i / 23
    d = spine_pts[min(23, i + 1)] - spine_pts[i - 1]; d /= np.linalg.norm(d)
    rb = 0.022 if t < 0.3 else (0.016 if t < 0.8 else 0.011)                    # lumbar fat, thoracic, cervical thin
    body = cyl(f'vb{i}', (0, 0, 0), rb, rb * 0.85, 10, None, rb * 0.25)
    proc = []
    back = A([0, 0, -1.0])
    proc.append(skin_tube(f'vs{i}', [(0, 0, -rb * 0.6), (0, -rb * 0.4, -rb * 2.4)], [rb * 0.35, rb * 0.22], 0))
    for sx in (-1, 1):
        proc.append(skin_tube(f'vt{i}{sx}', [(0, 0, -rb * 0.7), (sx * rb * 1.9, 0.0, -rb * 1.0)], [rb * 0.3, rb * 0.2], 0))
    v = join([body] + proc, f'vert{i}')
    xform(v, M(T(*p), look(d)))
    verts.append(v)
spine = join(verts, 'spine')
add(spine, 10, 3500)

def frame_at(t, extra=np.eye(4)):
    i = int(t * 23); p = spine_pts[i]
    d = spine_pts[min(23, i + 1)] - spine_pts[max(0, i - 1)]; d /= np.linalg.norm(d)
    return M(T(*p), look(d), extra)

# ------------------------------------------------------------------ the ribcage (built upright, front +z, then laid on the spine)
RIBS = []
for i in range(12):
    yb = -i * 0.024
    a_ = 0.06 + 0.085 * math.sin(math.pi * min(1.0, (i + 2.5) / 13))
    b_ = 0.07 + 0.04 * (i / 11)
    end = math.pi * (0.5 if i < 10 else (0.05 if i == 10 else -0.2))
    for sx in (-1, 1):
        pts = []
        for th in np.linspace(-math.pi / 2 - 0.25, end, 11):
            x = sx * a_ * math.cos(th) * (1.0 if th > -math.pi / 2 else 0.6)
            z = b_ * math.sin(th) + b_ - 0.02
            y = yb - 0.05 * smooth(-math.pi / 2, math.pi / 2, th) - 0.012 * math.sin(th + math.pi / 2)
            pts.append((x, y, z))
        RIBS.append(skin_tube(f'rib{i}{sx}', pts, [(0.006, 0.008), (0.0065, 0.011), (0.0065, 0.011), (0.006, 0.01), (0.005, 0.008)], 1))
sternum = blob('sternum', lambda x, y, z: (x * 0.018 * (1 - 0.3 * y), y * 0.09 - 0.1, z * 0.006 + 0.13), 8)
clav = [skin_tube(f'clav{sx}', [(0, 0.005, 0.12), (sx * 0.06, 0.012, 0.11), (sx * 0.13, 0.02, 0.06), (sx * 0.17, 0.015, 0.0)], [0.006, 0.0055, 0.005, 0.006], 1) for sx in (-1, 1)]
scap = [blob(f'scap{sx}', lambda x, y, z, sx=sx: (x * 0.05 + sx * 0.1, y * 0.07 - 0.07, z * 0.008 - 0.03 - 0.02 * np.abs(x)), 8) for sx in (-1, 1)]
cage = join(RIBS + [sternum] + clav + scap, 'cage')
xform(cage, frame_at(0.76))
# look() takes +y onto the spine: the cage was built y-up with its front +z, so it lies straight on
add(cage, 20, 6000)

# ------------------------------------------------------------------ the pelvis: ilium wings, sacrum, the pubic arch, the sockets
P0 = A([0, 0.14, -0.31])
il = []
for sx in (-1, 1):
    w = blob(f'ilium{sx}', lambda x, y, z, sx=sx: (sx * (0.08 + x * 0.055 * sx) , y * 0.06 + 0.05, z * 0.012 + 0.0 - 0.04 * (x * sx + 1) ** 2 * 0.25 + 0.02), 9)
    xform(w, RY(sx * 0.35))
    il.append(w)
    il.append(ellipsoid(f'acet{sx}', (sx * 0.09, 0.0, 0.03), (0.03, 0.03, 0.03), None, 6))
    il.append(skin_tube(f'isch{sx}', [(sx * 0.085, 0.0, 0.03), (sx * 0.07, -0.04, 0.02), (sx * 0.03, -0.03, 0.07), (0, -0.015, 0.085)], [0.016, 0.014, 0.01, 0.012], 1))
il.append(blob('sacrum', lambda x, y, z: (x * 0.045 * (0.5 + 0.5 * (y + 1) / 2), y * 0.06 + 0.03, z * 0.018 - 0.035), 8))
pel = fuse(il, 'pelvis', 0.004, 2500, 1)
# the obturator holes and the pelvic inlet read by paint; the sockets face out-front
xform(pel, M(T(*P0), RX(-0.35)))
add(pel, 30, 2500)
HIP = {1: P0 + A([0.09, -0.01, 0.03]), -1: P0 + A([-0.09, -0.01, 0.03])}

# ------------------------------------------------------------------ legs: the left knee up, the right slid out
KNEE = {1: A([0.12, 0.40, 0.04]), -1: A([-0.22, 0.09, 0.12])}
ANK = {1: A([0.13, 0.072, 0.27]), -1: A([-0.36, 0.06, 0.42])}
for k in (1, -1):
    h, kn, an = HIP[k], KNEE[k], ANK[k]
    top = h + A([k * 0.04, -0.015, -0.005])
    fe = long_bone(f'femur{k}', top, kn, 0.0125, (1.6, 2.0), 40 + k)
    neck = skin_tube(f'fneck{k}', [tuple(top), tuple(h)], [0.013, 0.011], 0)
    head = ellipsoid(f'fhead{k}', tuple(h), (0.022, 0.022, 0.022), None, 6)
    tro = ellipsoid(f'troch{k}', tuple(top + A([k * 0.014, 0.012, -0.006])), (0.015, 0.02, 0.015), None, 5)
    cond = end_knobs(f'cond{k}', kn - (kn - h) / np.linalg.norm(kn - h) * 0.012, kn - h, 0.017, 0.019)
    pat = ellipsoid(f'patella{k}', tuple(kn + (kn - h) / np.linalg.norm(kn - h) * 0.012 + A([0, 0.015, 0.02 if k > 0 else 0.0])), (0.02, 0.022, 0.009), None, 5)
    tib = long_bone(f'tibia{k}', kn + (an - kn) * 0.03, an, 0.012, (2.0, 1.5), 50 + k)
    fib = long_bone(f'fibula{k}', kn + (an - kn) * 0.06 + A([k * 0.022, 0, -0.01]), an + A([k * 0.022, 0.006, -0.008]), 0.005, (1.6, 1.8), 60 + k)
    add(join([fe, neck, head, tro] + cond + [pat], f'femurs{k}'), 40 + k)
    add(join([tib, fib], f'shins{k}'), 50 + k)

# ------------------------------------------------------------------ arms: the left across the lap, the right hanging to the floor
SH = {1: A([0.17, 0.585, -0.37]), -1: A([-0.16, 0.57, -0.38])}
ELB = {1: A([0.21, 0.31, -0.29]), -1: A([-0.25, 0.3, -0.34])}
WR = {1: A([0.03, 0.235, -0.1]), -1: A([-0.31, 0.04, -0.22])}
for k in (1, -1):
    s, e, w = SH[k], ELB[k], WR[k]
    hu = long_bone(f'hum{k}', s, e, 0.0105, (2.0, 1.7), 70 + k)
    hh = ellipsoid(f'humhead{k}', tuple(s + A([0, 0.006, 0])), (0.021, 0.021, 0.021), None, 6)
    ce = end_knobs(f'hcond{k}', e, e - s, 0.012, 0.014)
    ra = long_bone(f'radius{k}', e + A([k * 0.012, 0, 0.004]), w + A([k * 0.012, 0, 0]), 0.0065, (1.4, 1.9), 80 + k)
    ul = long_bone(f'ulna{k}', e + A([-k * 0.01, 0.004, -0.006]), w + A([-k * 0.012, 0.004, 0]), 0.0065, (2.0, 1.3), 90 + k)
    add(join([hu, hh] + ce + [ra, ul], f'arm{k}'), 70 + k, 1800)
# hands: carpals, five metacarpals, phalanges in three joints; the left lying over the right thigh, curled; the right on
# the floor palm up, fingers fallen open
def hand(k, wrist, fwd, up, curl, scatter=0.0, seed=0):
    fwd = A(fwd, float); fwd /= np.linalg.norm(fwd); up = A(up, float); up /= np.linalg.norm(up)
    side = np.cross(up, fwd)
    rnd = np.random.RandomState(seed)
    H = [ellipsoid(f'carp{k}{j}', tuple(wrist + fwd * 0.014 + side * (j - 1.5) * 0.009 + up * 0.003), (0.0055, 0.004, 0.005), None, 4) for j in range(4)]
    for f in range(5):
        off = (f - 2) * 0.011
        if f == 0:
            base = wrist + fwd * 0.018 + side * (-0.022 * k)
            d = fwd * 0.6 + side * (-0.8 * k)
        else:
            base = wrist + fwd * 0.026 + side * off * k * -1
            d = fwd + side * off * -k * 1.5
        d = d / np.linalg.norm(d)
        lens = [0.05, 0.03, 0.02, 0.015] if f else [0.035, 0.028, 0.02]
        p = base.copy()
        for j, L in enumerate(lens):
            dd = d * math.cos(curl * j * 0.5) - up * math.sin(curl * j * 0.5)
            q = p + dd * L + rnd.uniform(-scatter, scatter, 3) * [1, 0, 1]
            H.append(skin_tube(f'ph{k}{f}{j}', [tuple(p), tuple((p + q) / 2), tuple(q)], [0.0038 - j * 0.0005, 0.0028 - j * 0.0004, 0.0034 - j * 0.0005], 0))
            p = q + dd * 0.003
    return join(H, f'hand{k}')
add(hand(1, WR[1], (-0.6, -0.4, 0.5), (0.0, 1.0, 0.3), 0.9, 0.004, 3), 100, 1400)
add(hand(-1, WR[-1] + A([0, -0.025, 0]), (-0.15, -0.05, 1.0), (0, -1.0, 0.0), -0.15, 0.006, 4), 101, 1400)

# ------------------------------------------------------------------ the skull, dropped forward and to the side; the jaw fallen open
def build_skull():
    cr = blob('cranium', lambda x, y, z: (x * 0.072, y * 0.07 + 0.02, z * 0.092 - 0.01), 14)
    face = blob('face', lambda x, y, z: (x * 0.05, y * 0.04 - 0.035, z * 0.03 + 0.055), 10)
    brow = skin_tube('brow', [(-0.052, 0.008, 0.06), (0, 0.016, 0.082), (0.052, 0.008, 0.06)], [0.012, 0.013, 0.012], 1)
    cheeks = [skin_tube(f'zyg{sx}', [(sx * 0.03, -0.03, 0.07), (sx * 0.058, -0.022, 0.04), (sx * 0.064, -0.024, 0.0)], [0.011, 0.008, 0.006], 1) for sx in (-1, 1)]
    mast = [ellipsoid(f'mast{sx}', (sx * 0.056, -0.04, -0.03), (0.012, 0.018, 0.012), None, 5) for sx in (-1, 1)]
    sk = fuse([cr, face, brow] + cheeks + mast, 'skull', 0.0032, None, 2)
    for sx in (-1, 1):
        boolean(sk, ellipsoid(f'orb{sx}', (sx * 0.026, -0.008, 0.09), (0.019, 0.017, 0.03), None, 10))
    nose = blob('nasal', lambda x, y, z: (x * 0.011 * (1 + 0.5 * np.maximum(-y, 0)), y * 0.016 - 0.04, z * 0.03 + 0.09), 8)
    boolean(sk, nose)
    for sx in (-1, 1):
        boolean(sk, ellipsoid(f'temp{sx}', (sx * 0.075, -0.012, 0.012), (0.012, 0.026, 0.03), None, 8))
    displace(sk, lambda g, n: nz(g, 200, 5) * 0.0006 - smooth(0.004, 0.0, np.abs(g[:, 2] + 0.0 + 0.012 * np.sin(g[:, 0] * 120)) ) * smooth(0.04, 0.07, g[:, 1]) * 0.0012)
    decimate(sk, 7000)
    shade(sk)
    def scol(g, n):
        c = bone_col(g, n, 110)
        # the sockets and the nose deep and dark, the sutures, the teeth's line
        dark = (np.minimum(np.linalg.norm((g - [0.026, -0.008, 0.075]) / [0.02, 0.018, 0.02], axis=1), np.linalg.norm((g - [-0.026, -0.008, 0.075]) / [0.02, 0.018, 0.02], axis=1)) < 1.0)
        c = c * (1 - 0.75 * dark)[:, None]
        c = c * (1 - 0.7 * (np.linalg.norm((g - [0, -0.04, 0.082]) / [0.014, 0.018, 0.02], axis=1) < 1.0))[:, None]
        sut = smooth(0.0025, 0.0, np.abs(g[:, 2] + 0.012 * np.sin(g[:, 0] * 120))) * smooth(0.04, 0.07, g[:, 1])
        sut += smooth(0.0025, 0.0, np.abs(g[:, 0] + 0.004 * np.sin(g[:, 2] * 150))) * smooth(0.03, 0.08, g[:, 1]) * (g[:, 2] < 0.0)
        c = c * (1 - 0.45 * np.clip(sut, 0, 1))[:, None]
        return c
    paint(sk, scol)
    give(sk, M_BONE)
    teeth = []
    for i in range(14):
        a = (i / 13 - 0.5) * 2.4
        x, z = math.sin(a) * 0.03, math.cos(a) * 0.034 + 0.034
        if i in (4, 9): continue                                                    # two gone
        teeth.append(cyl(f'tu{i}', (x, -0.061, z), 0.0042 if abs(a) > 0.6 else 0.0032, 0.012, 6, None, 0.0012))
    tt = join(teeth, 'teethU'); shade(tt)
    paint(tt, lambda g, n: hexmix(0xc8b890, 0xe8dcc0, smooth(-0.07, -0.055, g[:, 1])))
    give(tt, M_TOOTH)
    beanie = blob('beanie', lambda x, y, z: (x * 0.076, np.maximum(y, -0.05) * 0.052 + 0.052, z * 0.088 - 0.045), 12)
    displace(beanie, lambda g, n: np.sin(np.arctan2(g[:, 2], g[:, 0]) * 70) * 0.0012 + smooth(0.0, -0.01, g[:, 1] - 0.03) * 0.004 + nz(g, 80, 6) * 0.002)
    boolean(beanie, blob('bcut', lambda x, y, z: (x * 0.2, y * 0.06 + 0.03 + 0.04 * smooth(-0.2, 1.0, z), z * 0.2 + 0.12), 6))
    shade(beanie)
    paint(beanie, lambda g, n: hexmix(0x8a2a24, 0xb03a30, smooth(-0.5, 0.5, nz(g, 60, 7))) * (1 - 0.3 * (np.abs(np.sin(np.arctan2(g[:, 2], g[:, 0]) * 70)) > 0.6))[:, None] * (1 - 0.35 * smooth(0.4, 0.8, nz(g, 30, 8) * 0.5 + 0.5))[:, None])
    give(beanie, M_KNIT)
    return join([sk, tt, beanie], 'skullset')
skull = build_skull()
xform(skull, M(T(0.05, 0.665, -0.29), RZ(0.4), RX(0.42), RY(-0.35)))
parts.append(skull)
# the mandible, fallen open onto the breastbone
md = []
for sx in (-1, 1):
    md.append(skin_tube(f'ramus{sx}', [(sx * 0.046, 0.045, -0.006), (sx * 0.048, 0.0, 0.0), (sx * 0.04, -0.012, 0.03), (sx * 0.018, -0.016, 0.056), (0, -0.016, 0.062)], [0.007, 0.008, 0.008, 0.008, 0.009], 1))
mand = join(md, 'mandible')
remesh(mand, 0.003); relax(mand, 0.5, 2)
add(mand, 120)
lt = [cyl(f'tl{i}', (math.sin((i / 11 - 0.5) * 2.2) * 0.028, -0.006, math.cos((i / 11 - 0.5) * 2.2) * 0.03 + 0.028), 0.0035, 0.01, 6, None, 0.001) for i in range(12) if i != 7]
ltj = join(lt, 'teethL'); shade(ltj); paint(ltj, lambda g, n: hexmix(0xc8b890, 0xe8dcc0, 0.5 + 0 * g[:, 0])); give(ltj, M_TOOTH)
jaw = join([mand, ltj], 'jaw')
parts.remove(mand)
xform(jaw, M(T(0.04, 0.53, -0.22), RZ(0.3), RX(1.3)))
parts.append(jaw)

# ------------------------------------------------------------------ what lasted: boots, the jacket's remains, the pack, a bottle, the stain
def boot(k, ankle, knee, fwd, roll):
    """a laced work boot: the foot flat on the floor along fwd (or rolled onto its side), the shaft round the ankle
    following the shin up toward the knee, a lugged sole"""
    fwd = A(fwd, float); fwd /= np.linalg.norm(fwd)
    sdir = (knee - ankle) / np.linalg.norm(knee - ankle)
    vamp = skin_tube(f'vamp{k}', [(0, 0.0, -0.035), (0, -0.01, 0.03), (0, -0.02, 0.1), (0, -0.025, 0.165)], [(0.05, 0.05), (0.05, 0.042), (0.047, 0.034), (0.032, 0.025)], 2)
    sole = box(f'sole{k}', (0, -0.048, 0.06), (0.105, 0.022, 0.29), None, 0.008, 2)
    tongue = box(f'tongue{k}', (0, 0.03, 0.03), (0.04, 0.06, 0.012), RX(0.35), 0.005, 2)
    foot = join([vamp, sole, tongue], f'foot{k}')
    ang = math.atan2(fwd[0], fwd[2])
    xform(foot, M(T(*ankle), RY(ang), T(0, -0.012, 0), RZ(roll), T(0, 0.012, 0)))
    shaft = skin_tube(f'shaft{k}', [tuple(ankle - sdir * 0.03), tuple(ankle + sdir * 0.05), tuple(ankle + sdir * 0.12)], [0.05, 0.047, 0.046], 2)
    rim = torus(f'brim{k}', 0.046, 0.007, 24, 6)
    xform(rim, M(T(*(ankle + sdir * 0.12)), look(sdir)))
    bb = join([foot, shaft, rim], f'boots{k}')
    displace(bb, lambda g, n: nz(g, 120, 130 + k) * 0.0015)
    decimate(bb, 2200)
    shade(bb, 1.0)
    def bc(g, n):
        c = hexmix(0x4a3420, 0x6e4c2e, smooth(-0.5, 0.5, nz(g, 60, 140 + k, 2)))
        low = smooth(0.026, 0.014, g[:, 1]) if roll == 0 else smooth(0.03, 0.0, np.abs((g - ankle) @ np.array([math.cos(ang) * math.cos(roll), math.sin(roll), -math.sin(ang) * math.cos(roll)]) + 0.05))
        c = c + (C(0x1a1612) - c) * (low * 0.9)[:, None]
        sc = smooth(0.6, 0.9, nz(g, 90, 145 + k) * 0.5 + 0.5)
        return c + (C(0x8a7458) - c) * (sc * 0.35)[:, None]
    paint(bb, bc, edge=0x9a7a54)
    give(bb, M_LEATH)
    return bb
parts.append(boot(1, ANK[1], KNEE[1], (0.05, 0, 1), 0.0))
parts.append(boot(-1, ANK[-1], KNEE[-1], (-0.9, 0, 0.45), -1.3))
# the jacket: rotted canvas crumpled behind the back and round the hips, one torn sleeve-end round the right wrist
jk = []
jk.append(blob('jback', lambda x, y, z: (x * 0.2, y * 0.2 + 0.38, z * 0.016 - 0.47 - 0.01 * x ** 2), 12))
jk.append(blob('jhip', lambda x, y, z: (x * 0.25 * (1 + 0.2 * z), np.maximum(y, -0.3) * 0.02 + 0.012, z * 0.11 - 0.33), 12))
jk.append(skin_tube('collar', [(-0.13, 0.6, -0.42), (-0.05, 0.63, -0.44), (0.06, 0.63, -0.44), (0.14, 0.6, -0.42)], [0.02, 0.022, 0.022, 0.02], 1))
jk.append(skin_tube('cuff', [tuple(WR[-1] + A([0.02, 0.03, -0.04])), tuple(WR[-1] + A([0.0, 0.03, -0.01]))], [0.024, 0.026], 1))
jac = fuse(jk, 'jacket', 0.005, 3500, 1)
displace(jac, lambda g, n: nz(g, 40, 150, 2) * 0.004 + np.abs(nz(g * [1, 0.4, 1], 60, 151)) * -0.006)
shade(jac)
paint(jac, lambda g, n: hexmix(0x4a4632, 0x6a6448, smooth(-0.5, 0.5, nz(g, 50, 152, 2))) * (1 - 0.45 * smooth(0.55, 0.9, nz(g, 70, 153) * 0.5 + 0.5))[:, None] * (1 - 0.5 * (np.abs(np.abs(g[:, 0]) - 0.03) < 0.004) * (g[:, 1] > 0.3))[:, None])
give(jac, M_CLOTH)
parts.append(jac)
# the backpack slumped against the wall beside them
pk = blob('pack', lambda x, y, z: (x * 0.13, np.maximum(y, -0.7) * 0.17 + 0.16, z * 0.075), 10)
warp(pk, lambda g: g + np.stack([0.0 * g[:, 0], -0.02 * smooth(0.2, 0.33, g[:, 1]) * (1 + np.cos(g[:, 0] * 30)), 0.0 * g[:, 0]], 1))
flap = blob('flap', lambda x, y, z: (x * 0.12, y * 0.012 + 0.31, z * 0.07 + 0.02 + 0.02 * np.maximum(-y, 0)), 8)
pkt = blob('pocket', lambda x, y, z: (x * 0.09, y * 0.07 + 0.12, z * 0.025 + 0.07), 8)
straps = [skin_tube(f'strap{sx}', [(sx * 0.06, 0.3, -0.07), (sx * 0.07, 0.18, -0.1), (sx * 0.06, 0.04, -0.08)], [0.012, 0.012, 0.012], 1) for sx in (-1, 1)]
pack = join([pk, flap, pkt] + straps, 'backpack')
decimate(pack, 2500)
displace(pack, lambda g, n: nz(g, 60, 160, 2) * 0.004)
xform(pack, M(T(-0.37, 0, -0.33), RY(0.5)))
shade(pack)
paint(pack, lambda g, n: hexmix(0x3a5a3a, 0x4e7050, smooth(-0.5, 0.5, nz(g, 60, 161, 2))) * (1 - 0.3 * smooth(0.7, 0.9, nz(g, 40, 162) * 0.5 + 0.5))[:, None] + C(0x2a2018) * (0.3 * smooth(0.05, 0.0, g[:, 1]))[:, None])
give(pack, M_CLOTH)
parts.append(pack)
bt = lathe('bottle', [(0, 0), (0.033, 0), (0.035, 0.005), (0.035, 0.15), (0.03, 0.17), (0.013, 0.2), (0.013, 0.225), (0.015, 0.23), (0, 0.23)], 16)
xform(bt, M(T(0.33, 0.035, 0.22), RZ(math.pi / 2), RX(0.5), T(0, -0.11, 0)))
shade(bt, 0.8)
paint(bt, lambda g, n: hexmix(0x6a9a7a, 0xa8d0b8, smooth(-0.3, 0.9, n[:, 1])))
give(bt, M_GLASS)
parts.append(bt)
stain = blob('stain', lambda x, y, z: (x * (0.3 + 0.05 * np.sin(z * 7) + 0.03 * np.sin(x * 11)), np.maximum(y, -0.2) * 0.001 + 0.0008, z * (0.24 + 0.04 * np.sin(x * 9)) - 0.15), 12)
shade(stain)
paint(stain, lambda g, n: hexmix(0x6a5848, 0x8a7660, smooth(-0.5, 0.5, nz(g, 30, 170, 2))) * 1.0)
give(stain, M_STAIN)
parts.append(stain)

main = join(parts, 'main')
main.data.name = 'main'
print('[skeleton] tris', tris(main))
finish_pixel([main], 'skeleton', tpm=36, poly=3000, spikes=0.95)
