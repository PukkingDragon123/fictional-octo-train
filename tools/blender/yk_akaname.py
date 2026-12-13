"""
AKANAME (yk_tsukumo.ts, buildAkaname): the filth-licker of the trash station and the well. A starved red thing the
size of a child, raw skin scabbed and crusted black with what it licks, every rib and knob of spine standing out,
a pot belly creased across, a rag on a cord at the hips; a big bald skull with the bone pushing through, sockets
too deep and too close, no nose but two slits, a mouth cut back nearly to the ears with a child's crowded teeth,
pointed torn ears, greasy wisps of hair. Parts in their rig frames (the rig scales the body by 1.4): hip, neck,
head, jaw, uarm/farm/hand L R, thigh/shin/foot L R. The eyes, lids and the long tongue stay in code.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from ykit import *

reset(20); mats(globals())

def ak_col(seed, pale=None):
    def f(g, n):
        c = hexmix(0x8a2a22, 0xc85a48, smooth(-0.6, 0.6, nz(g, 45, seed, 2)))
        c = c + (C(0xd8907c) - c) * (smooth(0.3, 0.7, nz(g, 140, seed + 1)) * 0.35)[:, None]           # stretched pale
        if pale is not None: c = c + (C(0xe0a08a) - c) * (pale(g, n) * 0.5)[:, None]
        f1, f2 = cells(g, 70, seed + 2)
        scab = smooth(0.28, 0.12, f1) * smooth(0.1, 0.5, nz(g, 30, seed + 3))
        c = c + (C(0x3a0e0a) - c) * (scab * 0.85)[:, None]                                            # scabs
        filth = smooth(0.25, 0.6, nz(g, 22, seed + 4, 2)) * smooth(0.3, -0.6, n[:, 1])                # crust underneath
        c = c + (C(0x2a2016) - c) * (filth * 0.7)[:, None]
        vein = smooth(0.05, 0.0, f2 - f1) * 0.3
        return c + (C(0x4a1a3a) - c) * vein[:, None]
    return f
def ak_disp(seed, ribs=None):
    def f(g, n):
        f1, f2 = cells(g, 70, seed + 2)
        d = smooth(0.28, 0.12, f1) * 0.0014 + nz(g, 120, seed + 5) * 0.0008 - smooth(0.06, 0.0, f2 - f1) * 0.0006
        return d + (ribs(g, n) if ribs else 0)
    return f
def piece(P, name, voxel, target, seed, disp=None, pale=None):
    ob = join(P, name)
    remesh(ob, voxel); relax(ob, 0.5, 2)
    displace(ob, ak_disp(seed, disp))
    decimate(ob, target)
    return hard(ob, M_SKIN, ak_col(seed, pale), edge=0xe8a890)

# ------------------------------------------------------------------ hip (trunk) frame: y -0.02 .. 0.31
def rx(yn): return 0.066 + 0.028 * np.exp(-(((yn - 0.08) / 0.12) ** 2)) + 0.024 * np.exp(-(((yn - 0.74) / 0.16) ** 2)) - 0.014 * np.exp(-(((yn - 0.42) / 0.1) ** 2))
def rz(yn): return 0.05 + 0.022 * np.exp(-(((yn - 0.72) / 0.18) ** 2))
def torso(x, y, z):
    yn = (y + 1) / 2
    belly = np.maximum(0, z) * 0.05 * np.exp(-(((yn - 0.3) / 0.13) ** 2)); sag = np.maximum(0, z) * np.exp(-(((yn - 0.2) / 0.08) ** 2)) * 0.012
    return x * rx(yn), -0.02 + yn * 0.33 - sag, z * (rz(yn) + belly) - np.where(z < 0, yn * yn * 0.01, 0)
P = [blob('torso', torso, 18)]
for k in range(9):
    yn = 0.1 + k * 0.1; y = -0.02 + yn * 0.33; z = -float(rz(yn)) - yn * yn * 0.01; h = 0.016 + math.sin(yn * math.pi) * 0.008
    P.append(ellipsoid(f'sp{k}', (0, y, z + 0.004), (0.011, h * 0.6, 0.014), look((0, 0.25, -1)), 5))
for s in (-1, 1):
    P.append(ellipsoid(f'scap{s}', (s * 0.05, 0.24, -float(rz(0.8)) - 0.002), (0.036, 0.01, 0.05), look((s * 0.4, 0.1, -1)), 6))
    P.append(skin_tube(f'clav{s}', [(s * 0.008, 0.292, 0.055), (s * 0.05, 0.296, 0.05), (s * 0.09, 0.3, 0.01)], [0.005, 0.007, 0.006], sub=1))
    P.append(ellipsoid(f'iliac{s}', (s * 0.075, 0.035, 0.03), (0.013, 0.018, 0.025), None, 5))
P.append(skin_tube('sternum', [(0, 0.16, float(rz(0.55)) + 0.004), (0, 0.22, float(rz(0.73)) + 0.006), (0, 0.27, float(rz(0.88)) + 0.002)], [0.006, 0.008, 0.006], sub=1))
def ribs(g, n):
    yn = (g[:, 1] + 0.02) / 0.33
    a = np.arctan2(g[:, 2], np.abs(g[:, 0]))
    side = smooth(-1.4, -0.9, a) * smooth(1.4, 1.0, a) * smooth(0.45, 0.52, yn) * smooth(0.95, 0.88, yn)
    r = np.zeros(len(g))
    for k in range(6):
        r += np.exp(-((yn - (0.52 + k * 0.07) + 0.04 * np.abs(a)) / 0.012) ** 2)
    belly = np.exp(-(g[:, 0] / 0.06) ** 2) * smooth(0.04, 0.08, g[:, 2]) * smooth(0.12, 0.05, g[:, 1]) * smooth(0.0, 0.04, g[:, 1])
    return (r * 0.006 - 0.002) * side - belly * smooth(0.6, 0.95, np.sin(g[:, 1] * 140) ** 2) * 0.003
hip = piece(P, 'hip_skin', 0.0016, 4200, 10, ribs, lambda g, n: smooth(0.3, 0.9, n[:, 2]) * smooth(0.2, 0.0, g[:, 1]))
# a rag on a cord round the hips, gone the colour of the filth it licks
cord = rope('cord', [(math.cos(a) * 0.088, 0.02 + math.sin(a * 3) * 0.004, math.sin(a) * 0.066) for a in np.linspace(0, 2 * math.pi, 25)], 0.0045, 2, 900, n=64, col=(0x3a2e20, 0x6a5a44))
rag_rows = []
for j in range(8):
    t = j / 7
    y = 0.02 - t * 0.12
    rag_rows.append([(x * (0.045 - t * 0.012) + math.sin(t * 3 + x) * 0.006, y, 0.074 + math.sin(x * 3 + t * 4) * 0.004 - t * 0.012) for x in np.linspace(-1, 1, 7)])
rag = grid_mesh('rag', rag_rows); solidify(rag, 0.0016)
def rag_col(g, n):
    c = hexmix(0x3a3022, 0x6a5a44, smooth(-0.5, 0.5, nz(g, 200, 11)))
    return c + (C(0x1a140c) - c) * (smooth(0.0, -0.08, g[:, 1]) * 0.6)[:, None]
rag = hard(rag, M_CLOTH, rag_col)
hipm = join([hip, cord, rag], 'hip')

# ------------------------------------------------------------------ neck (pivot hip + [0, 0.305, 0.012])
P = [skin_tube('nk', [(0, -0.02, 0), (0, 0.04, 0.004), (0, 0.1, 0)], [0.03, 0.018, 0.022], sub=2)]
for s in (-1, 1): P.append(skin_tube(f'cord{s}', [(s * 0.016, -0.005, 0.016), (s * 0.01, 0.05, 0.014), (s * 0.006, 0.095, 0.016)], [0.004, 0.0035, 0.003], sub=1))
for k in range(3): P.append(ellipsoid(f'nv{k}', (0, 0.01 + k * 0.03, -0.02), (0.007, 0.007, 0.011), None, 4))
neck = piece(P, 'neck', 0.0012, 1200, 20)

# ------------------------------------------------------------------ head (pivot neck + [0, 0.1, 0])
def skull(x, y, z):
    dent = np.zeros_like(x)
    for sx in (-1, 1):
        dent += np.exp(-((x - sx * 0.33) ** 2 * 1.4 + (y + 0.02) ** 2 * 2 + (z - 0.92) ** 2) / 0.04) * 0.2
    temple = np.exp(-((np.abs(x) - 0.9) ** 2 / 0.03 + (y - 0.1) ** 2 / 0.1)) * 0.07 * np.maximum(0, z + 0.5)
    brow = np.maximum(0, z) * np.exp(-(((y - 0.18) / 0.12) ** 2)) * 0.07; lo = np.maximum(0, -y)
    k = 1 - dent - temple + brow
    return x * (0.072 - lo * 0.018) * k, 0.07 + y * np.where(y > 0, 0.078, 0.06), z * 0.084 * k + np.maximum(0, z) * lo * 0.012
P = [blob('skull', skull, 20)]
for s in (-1, 1):
    P.append(sweep(f'ear{s}', [(s * 0.066, 0.06, -0.02), (s * 0.082, 0.082, -0.036), (s * 0.098, 0.105, -0.055)], lambda t: [(math.cos(b) * 0.013 * (1 - t * 0.9), math.sin(b) * 0.003) for b in np.linspace(0, 2 * math.pi, 8, endpoint=False)], n=10, up=(0, 1, 0.4)))
    P.append(sweep(f'gum{s}', [(s * 0.004, 0.026, 0.078), (s * 0.04, 0.03, 0.064), (s * 0.068, 0.034, 0.02)], lambda t: [(math.cos(b) * 0.005, math.sin(b) * 0.005) for b in np.linspace(0, 2 * math.pi, 6, endpoint=False)], n=10))
hd = join(P, 'head_skin')
remesh(hd, 0.0011); relax(hd, 0.5, 2)
def hd_disp(g, n):
    d = ak_disp(30)(g, n)
    # brow creases, cheek creases, the bone of the crown standing through
    brow = smooth(0.6, 0.95, np.sin(g[:, 1] * 450) ** 2) * smooth(0.1, 0.12, g[:, 1]) * smooth(0.15, 0.13, g[:, 1]) * smooth(0.03, 0.07, g[:, 2])
    return d - brow * 0.0016
displace(hd, hd_disp)
for s in (-1, 1):
    boolean(hd, ellipsoid('sock', (s * 0.024, 0.068, 0.066), (0.016, 0.013, 0.014), None, 6))
    boolean(hd, ellipsoid('nos', (s * 0.007, 0.04, 0.086), (0.0028, 0.008, 0.005), RZ(s * 0.4), 4))
boolean(hd, ellipsoid('mouth', (0, 0.012, 0.03), (0.066, 0.014, 0.07), None, 8))
decimate(hd, 3600)
head_skin = hard(hd, M_SKIN, ak_col(30, lambda g, n: smooth(0.1, 0.16, g[:, 1]) * smooth(0.3, 0.9, n[:, 1])), edge=0xf0b8a0)
inner = hard(ellipsoid('maw', (0, 0.012, 0.025), (0.06, 0.012, 0.06), None, 6), M_FLESH, lambda g, n: hexmix(0x1a0406, 0x3a0c10, smooth(-0.5, 0.5, nz(g, 200, 31))))
ue = lambda t: (math.cos(math.pi * 0.1 + t * math.pi * 0.8) * 0.064, 0.02 + abs(math.cos(math.pi * 0.1 + t * math.pi * 0.8)) * 0.01, math.sin(math.pi * 0.1 + t * math.pi * 0.8) * 0.078 - 0.008)
uteeth = teeth_row('ut', ue, 24, (0, -1, 0.1), 0.0095, 0.0042, 32, gaps=(6, 15), rot_fn=lambda t: math.pi / 2 - (math.pi * 0.1 + t * math.pi * 0.8))
hair = []
rng = random.Random(33)
for k in range(16):
    a = math.pi * (0.85 + k / 15 * 1.3) + rng.uniform(-0.1, 0.1); cs, sn = math.cos(a), math.sin(a); L = 0.08 + rng.uniform(0, 0.12)
    pts = [(cs * 0.03, 0.148, sn * 0.035), (cs * 0.062, 0.127, sn * 0.072), (cs * 0.076, 0.08, sn * 0.087), (cs * 0.082 + rng.uniform(-0.01, 0.01), 0.08 - L * 0.6, sn * 0.092), (cs * 0.084 + rng.uniform(-0.015, 0.015), 0.08 - L, sn * 0.094)]
    hair.append(sweep(f'h{k}', pts, lambda t: [(a_ * 0.0045 * (1 - 0.8 * t), b_ * 0.001) for (a_, b_) in rounded_poly(4, 1.0, 0.45, 1, rot=math.pi / 4)], n=10, up=(cs, 0.2, sn)))
hair = hard(join(hair, 'hair'), M_HAIR, lambda g, n: hexmix(0x0a0808, 0x241c18, smooth(-0.5, 0.5, nz(g, 400, 34))))
head = join([head_skin, inner, uteeth, hair], 'head')

# ------------------------------------------------------------------ jaw (pivot head + [0, 0.022, -0.02])
jw = blob('jaw', lambda x, y, z: (x * 0.058 * (1 - (z + 1) / 2 * 0.35), -0.012 + y * 0.014 - (z + 1) / 2 * 0.008, z * 0.052 + 0.045), 10)
remesh(jw, 0.001); relax(jw, 0.5, 2); displace(jw, ak_disp(40)); decimate(jw, 900)
jaw_skin = hard(jw, M_SKIN, ak_col(40))
le = lambda t: (math.cos(math.pi * 0.12 + t * math.pi * 0.76) * 0.054, 0.001, math.sin(math.pi * 0.12 + t * math.pi * 0.76) * 0.068 + 0.026)
lteeth = teeth_row('lt', le, 19, (0, 1, 0.1), 0.0085, 0.004, 41, gaps=(4, 12), rot_fn=lambda t: math.pi / 2 - (math.pi * 0.12 + t * math.pi * 0.76))
tgb = hard(ellipsoid('tgbed', (0, -0.003, 0.05), (0.048, 0.012, 0.048), None, 5), M_FLESH, lambda g, n: hexmix(0x3a0e14, 0x6a2028, smooth(-0.5, 0.5, nz(g, 200, 42))))
jaw = join([jaw_skin, lteeth, tgb], 'jaw')

# ------------------------------------------------------------------ limbs: sticks of bone under hanging hide; one knob per joint, on the pivot
def claw(name, base, d, L, w):
    ob = blob(name, lambda x, y, z: (x * w * (1 - (y + 1) / 2) ** 0.8, (y + 1) / 2 * L, z * w * 0.8 * (1 - (y + 1) / 2) ** 0.8 - ((y + 1) / 2) ** 2 * L * 0.3), 3)
    xform(ob, M(T(*base), look(d)))
    return ob
claw_col = lambda g, n: hexmix(0x0e0a08, 0x2a201a, smooth(-0.5, 0.5, nz(g, 500, 51)))
limbs = []
for s in (-1, 1):
    sd = 'L' if s < 0 else 'R'
    P = [skin_tube('ua', [(0, 0.012, 0), (s * 0.004, -0.105, 0.004), (0, -0.2, 0)], [0.018, 0.011, 0.012], sub=2), ellipsoid('sh', (0, 0, 0), (0.02, 0.02, 0.02), None, 5),
         sweep('flap', [(0, -0.02, -0.012), (s * 0.004, -0.1, -0.02), (0, -0.19, -0.014)], lambda t: [(a_ * 0.003, b_ * (0.004 + 0.012 * math.sin(t * math.pi))) for (a_, b_) in rounded_poly(6, 1.0, 0.4, 2)], n=14, up=(0, 0, -1))]
    limbs.append(piece(P, 'uarm' + sd, 0.0011, 700, 60 + s))
    P = [skin_tube('fa', [(0, 0, 0), (0, -0.105, 0.006), (0, -0.2, 0)], [0.012, 0.009, 0.01], sub=2), ellipsoid('el', (0, 0, 0), (0.016, 0.016, 0.016), None, 5)]
    limbs.append(piece(P, 'farm' + sd, 0.0009, 600, 70 + s))
    P = [ellipsoid('palm', (0, -0.018, 0.004), (0.018, 0.022, 0.008), None, 6), ellipsoid('wr', (0, 0, 0), (0.012, 0.012, 0.012), None, 4)]
    cl = []
    for k in (-1, 0, 1):
        a = k * 0.3; L = 0.1 if k == 0 else 0.085
        b = (math.sin(a) * 0.012, -0.035, 0.004); m1 = (math.sin(a) * (0.012 + L * 0.45), -0.035 - math.cos(a) * L * 0.45, 0.02); e = (math.sin(a) * (0.012 + L), -0.035 - math.cos(a) * L * 0.9, 0.03)
        P.append(skin_tube(f'fi{k}', [(b[0] * 0.5, -0.02, 0.004), b, m1, e], [0.0058, 0.0055, 0.0046, 0.0036], sub=1))
        P.append(ellipsoid(f'kn{k}', m1, (0.0055, 0.006, 0.0055), None, 3))
        cl.append(claw(f'cl{k}', e, (math.sin(a) * 0.4, -0.9, 0.5), 0.03, 0.0038))
    hand = piece(P, 'handh' + sd, 0.0008, 1200, 80 + s)
    limbs.append(join([hand, hard(join(cl, 'claws'), M_BONE, claw_col)], 'hand' + sd))
    P = [skin_tube('th', [(0, 0.015, 0), (s * 0.004, -0.11, 0.006), (0, -0.21, 0)], [0.028, 0.019, 0.019], sub=2), ellipsoid('hj', (0, 0, 0), (0.028, 0.028, 0.028), None, 5)]
    limbs.append(piece(P, 'thigh' + sd, 0.0013, 700, 90 + s))
    P = [skin_tube('sh', [(0, 0, 0), (0, -0.15, -0.008), (0, -0.29, 0)], [0.018, 0.013, 0.013], sub=2), ellipsoid('knee', (0, 0, 0.004), (0.024, 0.024, 0.024), None, 5)]
    P += [ellipsoid(f'ank{sx}', (sx * 0.012, -0.296, 0), (0.007, 0.007, 0.007), None, 3) for sx in (-1, 1)]
    limbs.append(piece(P, 'shin' + sd, 0.0011, 700, 100 + s))
    P = [blob('ft', lambda x, y, z: (x * 0.02 * (0.8 + (z + 1) / 2 * 0.3), -0.008 + y * 0.012 * (1 - (z + 1) / 2 * 0.4), 0.04 + z * 0.065), 8), ellipsoid('ac', (0, 0, 0), (0.016, 0.016, 0.016), None, 4),
         skin_tube('toe', [(0, -0.008, 0.095), (0, -0.008, 0.14), (0, -0.012, 0.18)], [0.011, 0.009, 0.008], sub=1)]
    foot = piece(P, 'foott' + sd, 0.001, 900, 110 + s)
    limbs.append(join([foot, hard(claw('tcl', (0, -0.008, 0.176), (0, -0.25, 1), 0.05, 0.0075), M_BONE, claw_col)], 'foot' + sd))

finish([hipm, neck, head, jaw] + limbs, 1024, 512, 'yk_akaname', jpeg=True)
