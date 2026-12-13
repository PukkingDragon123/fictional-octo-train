"""
BAKE-ZORI (yk_tsukumo.ts, buildZori): a worn straw sandal that turned. Parts in the sole's frame (the sandal lying in
x-y, its length along y with the toe at +y, its top facing +z): 'sole' (two slabs of woven rush, a braided rim,
fraying at the heel, red velvet hanao from a toe knot, the straw burst open round a puckered lip of a person's skin
for its eye, and across the heel a mouth of skin lips and crowded human teeth over a dark throat) and 'tongue'.
The eye, its lid and the one bare human leg (HumanRig) stay in code.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from ykit import *

reset(20); mats(globals())
ZL, ZW, ZT = 0.3, 0.13, 0.036
def outline(y):
    t = y / ZL
    return ZW * (1 - 0.13 * np.exp(-(((t + 0.15) / 0.3) ** 2))) * np.where(t > 0, 1 - t * t * 0.08, 1 - t * t * 0.1)
def slab(name, z0, th, grow):
    # the unit sphere squashed into a flat rounded slab with the sandal's outline
    def f(x, y, z):
        yy = y * (ZL + grow); w = outline(y * ZL) + grow
        k = np.minimum(1, np.abs(z) * 2.6)
        return x * w, yy, z0 + th * 0.5 + np.sign(z) * k * th * 0.5
    return blob(name, f, 12)
base = slab('base', -0.02, 0.022, 0.006)
top = slab('top', 0.0, ZT, 0.0)
# the weave: rush strands across, bound every few cm by cords along its length; worn hollow under the foot
def weave(g, n):
    up = smooth(0.3, 0.8, n[:, 2])
    across = np.abs(np.sin(g[:, 1] * 420)) ** 0.5 * 0.0012
    cords = np.exp(-((np.mod(g[:, 0] + 0.5, 0.036) - 0.018) / 0.003) ** 2) * 0.0016
    foot = np.exp(-((g[:, 0] / 0.05) ** 2 + ((g[:, 1] - 0.02) / 0.14) ** 2)) * 0.004 + np.exp(-((g[:, 0] / 0.04) ** 2 + ((g[:, 1] + 0.2) / 0.06) ** 2)) * 0.003
    return (across + cords - foot) * up
subsurf(top, 1)
displace(top, weave)
def top_col(g, n):
    c = hexmix(0x7a5a2c, 0xe4c88c, smooth(-0.5, 0.5, nz(g * [1, 0.2, 1], 300, 3)) * 0.3 + 0.7 * np.abs(np.sin(g[:, 1] * 420)) ** 0.6)
    cords = np.exp(-((np.mod(g[:, 0] + 0.5, 0.036) - 0.018) / 0.003) ** 2)
    c = c + (C(0x6a4a24) - c) * (cords * 0.6)[:, None]
    foot = np.exp(-((g[:, 0] / 0.055) ** 2 + ((g[:, 1] - 0.0) / 0.17) ** 2))
    c = c + (C(0x4a3018) - c) * (foot * 0.55)[:, None]                           # black with years of feet
    return c + (C(0x5a4a2a) - c) * (smooth(0.4, 0.7, nz(g, 40, 4, 2)) * 0.4)[:, None]
hard(top, M_STRAW, top_col)
hard(base, M_STRAW, lambda g, n: hexmix(0x4a3418, 0x7a5a32, smooth(-0.5, 0.5, nz(g * [1, 0.2, 1], 300, 5))))
parts = [base, top]
# the braided rim: two strands twisted round the edge
pts = []
for i in range(97):
    a = i / 96 * 2 * math.pi; y = math.sin(a) * ZL; w = float(outline(np.array(y))) + 0.004
    pts.append((math.cos(a) * w, y, ZT * 0.55))
rim = rope('rim', pts, 0.0085, 2, 520, n=128, col=(0x8a6a34, 0xc8a460))
parts.append(rim)
# fraying straws off the worn heel
rng = random.Random(7)
fr = []
for k in range(14):
    x = -0.07 + k * 0.011; a = rng.uniform(-0.6, 0.6)
    fr.append(sweep(f'fray{k}', [(x, -ZL + 0.01, ZT * 0.5), (x + math.sin(a) * 0.02, -ZL - 0.02, ZT * 0.4), (x + math.sin(a) * 0.035, -ZL - 0.035 - rng.uniform(0, 0.02), ZT * 0.15)], lambda t: [(math.cos(b) * 0.0016, math.sin(b) * 0.0011) for b in np.linspace(0, 2 * math.pi, 4, endpoint=False)], n=6))
parts.append(hard(join(fr, 'fray'), M_STRAW, lambda g, n: hexmix(0x9a7a40, 0xd0b070, smooth(-0.5, 0.5, nz(g, 500, 6)))))
# the hanao: padded straps of red velvet, twisted, from a fat knot at the toe hole
toe = (0, ZL * 0.62, ZT + 0.006)
hn = []
for sx in (-1, 1):
    end = (sx * (float(outline(np.array(-ZL * 0.12))) - 0.012), -ZL * 0.12, ZT + 0.004)
    path = [(toe[0] + (end[0] - toe[0]) * t, toe[1] + (end[1] - toe[1]) * t, toe[2] + math.sin(t * math.pi) * 0.075) for t in np.linspace(0, 1, 10)]
    hn.append(rope(f'strap{sx}', path, 0.012, 2, 300, n=40, col=(0x5a0a0a, 0xb02018), mat=M_CLOTH))
    hn.append(hard(ellipsoid(f'peg{sx}', (end[0], end[1], end[2] - 0.004), (0.012, 0.012, 0.007), None, 4), M_CLOTH, lambda g, n: C(0x5a0c0a, len(g))))
kn = ellipsoid('knot', (toe[0], toe[1], toe[2] + 0.006), (0.02, 0.02, 0.014), None, 5)
displace(kn, lambda g, n: nz(g, 300, 8) * 0.002)
hn.append(hard(kn, M_CLOTH, lambda g, n: hexmix(0x5a0a0a, 0x9a1814, smooth(-0.5, 0.5, nz(g, 300, 9)))))
parts += hn
# the eye socket: the straw burst back in broken ends round a puckered lip of a person's skin
ey = -ZL * 0.06
lip = sweep('elip', None, lambda t: [(math.cos(b) * 0.013 * (1 + 0.2 * math.sin(t * 40)), math.sin(b) * 0.009) for b in np.linspace(0, 2 * math.pi, 8, endpoint=False)],
            path=[(math.cos(a) * 0.08, ey + math.sin(a) * 0.074, ZT + 0.002) for a in np.linspace(0, 2 * math.pi, 33)], up=(0, 0, 1), caps=False)
parts.append(hard(lip, M_SKIN, lambda g, n: hexmix(0xa88070, 0xd4b4a0, smooth(-0.5, 0.5, nz(g, 300, 10))) + (C(0x8a3a3a) - C(0xa88070)) * smooth(0.0, -0.8, n[:, 2] * 0 + (np.hypot(g[:, 0], g[:, 1] - ey) - 0.08) / 0.01)[:, None] * 0.5))
br = []
for k in range(22):
    a = k / 22 * 2 * math.pi + rng.uniform(-0.1, 0.1); r0 = 0.09; L = 0.012 + rng.uniform(0, 0.022)
    br.append(sweep(f'brk{k}', [(math.cos(a) * r0, ey + math.sin(a) * r0 * 0.92, ZT), (math.cos(a) * (r0 + L * 0.5), ey + math.sin(a) * (r0 + L * 0.5) * 0.92, ZT + L * 0.6), (math.cos(a) * (r0 + L), ey + math.sin(a) * (r0 + L) * 0.92, ZT + L * 0.8)],
                    lambda t: [(math.cos(b) * 0.0018, math.sin(b) * 0.0012) for b in np.linspace(0, 2 * math.pi, 4, endpoint=False)], n=5))
parts.append(hard(join(br, 'broken'), M_STRAW, lambda g, n: hexmix(0x9a7a40, 0xd8bc80, smooth(-0.5, 0.5, nz(g, 500, 11)))))
# the mouth across the heel: lips of skin, crowded teeth, a dark throat down into the straw
my = -ZL * 0.66
throat = ellipsoid('throat', (0, my, ZT - 0.004), (0.068, 0.03, 0.03), None, 6)
parts.append(hard(throat, M_FLESH, lambda g, n: hexmix(0x14040a, 0x3a1014, smooth(-0.5, 0.5, nz(g, 200, 12)))))
mlip = sweep('mlip', None, lambda t: [(math.cos(b) * 0.0085, math.sin(b) * 0.007) for b in np.linspace(0, 2 * math.pi, 8, endpoint=False)],
             path=[(math.cos(a) * 0.074, my + math.sin(a) * 0.032 + (0.004 if math.sin(a) > 0 else 0), ZT + 0.004) for a in np.linspace(0, 2 * math.pi, 33)], up=(0, 0, 1), caps=False)
displace(mlip, lambda g, n: np.sin(np.arctan2(g[:, 1] - my, g[:, 0]) * 30) * 0.0008)
parts.append(hard(mlip, M_SKIN, lambda g, n: hexmix(0x9a6a60, 0xc89a8c, smooth(-0.5, 0.5, nz(g, 300, 13)))))
parts.append(teeth_row('ut', lambda t: (-0.06 + t * 0.12, my + 0.021 - math.sin(t * math.pi) * 0.004, ZT + 0.006), 13, (0, -1, 0.3), 0.013, 0.006, 51, gaps=(3,), rot_fn=lambda t: 0.0))
parts.append(teeth_row('lt', lambda t: (-0.056 + t * 0.112, my - 0.021 + math.sin(t * math.pi) * 0.004, ZT + 0.006), 12, (0, 1, 0.3), 0.012, 0.0058, 52, gaps=(7,), rot_fn=lambda t: 0.0))
sole = join(parts, 'sole')

def tc(t): return (math.sin(t * 5) * 0.016, -0.04 * t - 0.28 * t * t, 0.012 + 0.05 * math.sin(t * math.pi * 0.5) - 0.2 * t * t)
tg = sweep('tongue', [tc(t) for t in np.linspace(0, 1, 10)], lambda t: [(math.cos(b) * 0.026 * (1 - 0.35 * t), math.sin(b) * 0.008 * (1 - 0.3 * t)) for b in np.linspace(0, 2 * math.pi, 10, endpoint=False)], n=22, up=(1, 0, 0))
subsurf(tg, 1)
tg = hard(tg, M_FLESH, lambda g, n: hexmix(0x7a5a60, 0xb0848c, smooth(-0.5, 0.5, nz(g, 300, 14))))
drop = hard(ellipsoid('spit', (tc(1)[0], tc(1)[1] - 0.01, tc(1)[2] - 0.006), (0.005, 0.009, 0.005), None, 3), M_EYE, lambda g, n: C(0xd8e8e4, len(g)))
tongue = join([tg, drop], 'tongue')
finish([sole, tongue], 1024, 512, 'yk_zori')
