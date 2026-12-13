"""
BETOBETO-SAN (yk_tsukumo.ts, buildBetobeto): almost nothing to see on the road after dark. Parts: 'blob' (drawn as
a faint ghost: a lumpy smoke-grey body like a rice ball with a split grin cheek to cheek, crammed with a person's
small teeth, a tongue lolling, two small eyes set much too far apart, stub arms) and 'getaL' / 'getaR' (the only
solid things: old geta, the wood split and black with mud, the thongs frayed).
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from ykit import *

reset(20); mats(globals())
cy, Rb, SY = 0.4, 0.36, 0.92
def onS(x, y, off=0.0):
    dy = (y - cy) / (Rb * SY)
    return np.array([x, y, Rb * math.sqrt(max(0.0, 1 - (x / Rb) ** 2 - dy * dy)) + off])

body = blob('body', lambda x, y, z: (x * Rb * (1 + 0.06 * np.maximum(0, -y)), cy + y * Rb * SY - np.maximum(0, -y) ** 3 * 0.04, z * Rb), 14)
lump = ellipsoid('crown', (0.02, cy + 0.3, -0.04), (0.09, 0.07, 0.09), None, 6)
P = [body, lump]
for sx in (-1, 1):
    P.append(ellipsoid(f'cheek{sx}', tuple(onS(sx * 0.22, cy + 0.02, -0.03)), (0.06, 0.05, 0.05), None, 6))
    P.append(skin_tube(f'arm{sx}', [(sx * 0.3, cy - 0.02, 0.04), (sx * 0.37, cy - 0.1, 0.06), (sx * 0.39, cy - 0.17, 0.07)], [0.06, 0.05, 0.04], sub=1))
    for f in (-1, 0, 1):
        P.append(skin_tube(f'f{sx}{f}', [(sx * 0.39 + f * 0.022, cy - 0.17, 0.07), (sx * 0.4 + f * 0.03, cy - 0.23, 0.085)], [0.018, 0.013], sub=1))
hide = join(P, 'hide')
remesh(hide, 0.006); relax(hide, 0.5, 2)
# the grin: a split cut deep into it from cheek to cheek
W = 0.25
def grin(g, n):
    x = g[:, 0]; y = g[:, 1]
    yT = cy - 0.03 + 0.06 * (x / W) ** 2; yB = cy - 0.03 - 0.15 * np.sqrt(np.maximum(0, 1 - (x / W) ** 2))
    inside = (np.abs(x) < W) & (y < yT) & (y > yB) & (g[:, 2] > 0.1)
    edge = np.exp(-((y - yT) / 0.012) ** 2) + np.exp(-((y - yB) / 0.012) ** 2)
    lumps = nz(g, 25, 3) * 0.012
    return np.where(inside, -0.05 * np.minimum(1, (np.minimum(yT - y, y - yB)) / 0.02), 0) + edge * 0.006 * (np.abs(x) < W) * (g[:, 2] > 0.1) + lumps
displace(hide, grin)
decimate(hide, 4000)
def hide_col(g, n):
    c = hexmix(0x3a3642, 0x6e6a78, smooth(-0.6, 0.6, nz(g, 30, 4, 2)))
    x = g[:, 0]; y = g[:, 1]
    yT = cy - 0.03 + 0.06 * (x / W) ** 2; yB = cy - 0.03 - 0.15 * np.sqrt(np.maximum(0, 1 - (x / W) ** 2))
    inside = ((np.abs(x) < W) & (y < yT - 0.004) & (y > yB + 0.004) & (g[:, 2] > 0.1)).astype(float)
    c = c + (C(0x200608) - c) * inside[:, None]
    return c + (C(0x8a8694) - c) * (smooth(0.5, 0.7, nz(g, 90, 5)) * 0.4)[:, None]
hard(hide, M_SKIN, hide_col)
parts = [hide]
# far too many small teeth along both lips, a tongue in the bottom of it, eyes too far apart
ucurve = lambda t: tuple(onS(-W * 0.92 + t * W * 1.84, cy - 0.03 + 0.06 * ((-W * 0.92 + t * W * 1.84) / W) ** 2 - 0.006, -0.012))
lcurve = lambda t: tuple(onS(-W * 0.8 + t * W * 1.6, cy - 0.03 - 0.15 * math.sqrt(max(0, 1 - ((-W * 0.8 + t * W * 1.6) / W) ** 2)) + 0.008, -0.02))
parts.append(teeth_row('ut', ucurve, 26, (0, -1, 0.2), 0.03, 0.011, 41, gaps=(4, 17), rot_fn=lambda t: -(t - 0.5) * 1.4))
parts.append(teeth_row('lt', lcurve, 20, (0, 1, 0.25), 0.024, 0.01, 42, gaps=(9,), rot_fn=lambda t: -(t - 0.5) * 1.2))
tg = blob('tongue', lambda x, y, z: (x * 0.075, y * 0.03, z * 0.07), 5); xform(tg, T(*onS(0.05, cy - 0.15, -0.03)))
parts.append(hard(tg, M_FLESH, lambda g, n: hexmix(0x8a2a3a, 0xc85a6a, smooth(-0.5, 0.5, nz(g, 200, 43)))))
for sx in (-1, 1):
    e = onS(sx * 0.17, cy + 0.13, -0.02)
    parts.append(eyeball(f'eye{sx}', tuple(e), 0.032, (sx * 0.15, 0.05, 1), iris=0x2a2420, iris2=0x0a0808, pupil='round', white=0xd8d0c0, ir=0.75, res=3))
blobm = join(parts, 'blob')

# ------------------------------------------------------------------ the geta, solid
gl = geta('getaL', (0, 0, 0), 0.95, wood=(0x6a5438, 0xa08a68), hanao=0x8a2016, worn=1.4)
gr = geta('getaR', (0, 0, 0), 0.95, wood=(0x6a5438, 0xa08a68), hanao=0x8a2016, worn=1.4, yaw=0.0)
# mud caked on the teeth and the board's edges
for gg in (gl, gr):
    pass
finish([blobm, gl, gr], 1024, 512, 'yk_betobeto')
