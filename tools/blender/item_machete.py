"""The machete (item 'machete'): a bright ground-steel blade with a long belly and a clipped point, flat-ground to a
polished edge bevel, brushed flats and a dull spine, freckles of rust; a black polymer handle with finger grooves, a
guard lip, a flared pommel with a lanyard hole, three domed steel rivets, checkered panels. Item frame: lying flat
(blade in the floor plane, edge toward +z), handle at -x; tipped a degree so the handle and the point both touch."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(24)
X0, X1 = -0.165, 0.345                       # blade from inside the handle to the point
def spine(x):                               # the back of the blade (z), dropping to the point
    t = (x - X0) / (X1 - X0)
    return -0.022 - 0.002 * t + max(0.0, t - 0.86) / 0.14 * 0.024
def edge(x):                                # the edge (z): a long belly that sweeps up into the point
    t = (x - X0) / (X1 - X0)
    w = 0.024 + 0.019 * smooth(0.0, 0.78, t) - 0.043 * smooth(0.8, 1.0, t) ** 1.5
    return w
def thick(u, x):                            # the section: flat at the spine side, then the grind bevel to the edge
    t = (x - X0) / (X1 - X0)
    T0 = 0.0042 * (1 - 0.45 * t)
    return T0 * (1 - smooth(0.62, 1.0, u) * 0.9) + 0.0003

NX, NU = 72, 12
us = np.r_[np.linspace(0, 0.6, 5), np.linspace(0.66, 1.0, NU - 5)]
xs = np.linspace(X0, X1 - 0.0015, NX)
top, bot = [], []
for x in xs:
    zs, ze = spine(x), edge(x)
    if ze - zs < 0.002: ze = zs + 0.002
    top.append([(x, thick(u, x) / 2, zs + (ze - zs) * u) for u in us])
    bot.append([(x, -thick(u, x) / 2, zs + (ze - zs) * u) for u in us])
# one closed ring per station: top across (spine->edge), then bottom back (edge->spine)
rows = [t + b[::-1] for t, b in zip(top, bot)]
blade = grid_mesh('blade', rows, close_u=True, cap=True)
shade(blade, sharp=math.radians(28))

def blade_col(g, n):
    u = np.clip((g[:, 2] - np.array([spine(x) for x in g[:, 0]])) / np.maximum(0.002, np.array([edge(x) - spine(x) for x in g[:, 0]])), 0, 1)
    flats = hexmix(0x7e8a96, 0x9ca8b4, smooth(-0.6, 0.6, nz(g * [0.15, 1, 4], 160, 2)))      # brushed along x
    bevel = hexmix(0xc8d4de, 0xeef4f8, smooth(-0.5, 0.5, nz(g, 300, 3)))
    c = flats + (bevel - flats) * smooth(0.6, 0.68, u)[:, None]
    spine_d = smooth(0.08, 0.0, u)
    c = c + (C(0x5e6670) - c) * spine_d[:, None]
    rust = smooth(0.5, 0.66, nz(g, 420, 9, 2)) * smooth(0.35, 0.05, u)
    c = c + (C(0x7a4424) - c) * (rust * 0.7)[:, None]
    return c
paint(blade, blade_col, edge=0xf8fbff)
give(blade, material('mc_steel', grain=(500, 0.07), ao=(0.006, 0.4), wear=(0.53, 0.6, 0.6), surf='steel'))

# the handle: an oval section swelling into finger grooves underneath, a guard lip at the front, a flared pommel
H0, H1 = -0.29, -0.145
def handle(x, y, z):
    t = (x + 1) / 2                         # 0 at the pommel, 1 at the guard
    X = H0 + t * (H1 - H0)
    flare = 0.007 * smooth(0.14, 0.0, t) + 0.006 * smooth(0.88, 1.0, t)
    grooves = 0.003 * np.maximum(0, np.sin((t - 0.2) / 0.6 * math.pi * 3)) * (t > 0.2) * (t < 0.8)
    wz = 0.0175 + flare - grooves * (z > 0)
    wy = 0.0135 + flare * 0.45
    return X, y * wy, z * wz - 0.002 + 0.002 * (z > 0) * 0
hd = blob('handle', lambda x, y, z: handle(x, y, z), 18)
# grip ribs: shallow grooves pressed across the flat faces between the rivets
def ribs(g, n):
    on = smooth(0.6, 0.85, np.abs(n[:, 1])) * (g[:, 0] > -0.27) * (g[:, 0] < -0.16)
    return -0.0005 * smooth(0.55, 0.95, np.sin((g[:, 0] * 1.0 + g[:, 2] * 0.35) * 520) ** 2) * on
displace(hd, ribs)
# the lanyard hole through the pommel
cutter = cyl('hole', (-0.281, 0, 0.0), 0.0032, 0.06, 16, axis='y')
boolean(hd, cutter)
shade(hd, sharp=math.radians(50))
paint(hd, lambda g, n: hexmix(0x1a1d1f, 0x2c3134, smooth(-0.5, 0.5, nz(g, 200, 4))), edge=0x4a5054)
give(hd, material('mc_grip', grain=(700, 0.12), ao=(0.006, 0.6), wear=(0.54, 0.62, 0.5), surf='plastic'))

# the rivets: domed steel heads both sides, set into a shallow counterbore
rivs = []
for x in (-0.25, -0.212, -0.174):
    for s_ in (1, -1):
        r = lathe('riv', [(0, 0), (0.0042, 0), (0.0042, 0.0008), (0.0036, 0.0016), (0.0022, 0.0021), (0, 0.0023)], 16)
        xform(r, M(T(x, s_ * 0.0130, -0.0005), RX(0 if s_ > 0 else math.pi)))
        rivs.append(r)
riv = join(rivs, 'rivets')
shade(riv, sharp=math.radians(60))
paint(riv, lambda g, n: hexmix(0xb8c0c6, 0xe0e6ea, smooth(0.4, 0.95, n[:, 1] ** 2)), edge=0xffffff)
give(riv, material('mc_riv', grain=(800, 0.05), ao=(0.004, 0.5), surf='steel'))

parts = [blade, hd, riv]
m = join(parts, 'main')
# lay it down: tip a degree about z so the handle's underside and the point both touch the floor
g = get_co(m)
lo_h = g[g[:, 0] < H1][:, 1].min(); lo_t = g[g[:, 0] > X1 - 0.02][:, 1].min()
xh = g[g[:, 0] < H1][:, 0].mean(); xt = X1 - 0.01
ang = math.atan2(lo_t - lo_h, xt - xh)
xform(m, RZ(-ang))
ground([m])
finish([m], 512, 256, 'machete')
