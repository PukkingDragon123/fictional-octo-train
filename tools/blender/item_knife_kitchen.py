"""The kitchen knife (item 'knife_kitchen'): a 20 cm chef's knife lying flat. A full flat-ground stainless blade,
a tall heel, a long belly sweeping up to the point, a satin brushed finish with a bright polished edge bevel, water
spots and one dried smear; a forged bolster flowing into the blade; a full-tang handle: black acetal scales with the
steel tang showing all round their edge, three steel rivets (the middle one a compound ring rivet), a palm swell and
a flared, rounded butt. Item frame: blade flat in the floor plane, edge toward +z, handle at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
X0, X1 = -0.004, 0.205
def tt(x): return (x - X0) / (X1 - X0)
def spine(x):
    t = tt(x)
    return -0.0045 + 0.0105 * np.clip((t - 0.62) / 0.38, 0, 1) ** 2
def edge(x):
    t = tt(x)
    tip = spine(X1)
    b = np.clip((t - 0.42) / 0.58, 0, 1)
    return 0.0405 - (0.0405 - tip) * b ** 1.6 + 0.0012 * smooth(0.06, 0.0, t)
def thick(u, x):
    t = tt(x)
    T0 = 0.0024 * (1 - 0.55 * t)
    return T0 * (1 - smooth(0.0, 0.93, u) * 0.8) * (1 - smooth(0.93, 1.0, u) * 0.7) + 0.00018
blade = blade_mesh('blade', X0, X1 - 0.0008, spine, edge, thick, nx=80,
                   us=np.r_[np.linspace(0, 0.9, 9), np.linspace(0.93, 1.0, 4)], sharp=24)
def blade_c(g, n):
    u = blade_u(g, spine, edge)
    c = steel_col(g, u, bev=0.92, flats=(0x7a848c, 0x98a2aa), bright=(0xd8e0e6, 0xf2f6f8), rust=0.0, seed=3)
    spots = smooth(0.62, 0.7, nz(g, 900, 8)) * 0.25                     # water spots
    c = c + (C(0x7c8288) - c) * spots[:, None]
    sm = np.exp(-((g[:, 0] - 0.105) / 0.03) ** 2) * smooth(0.55, 0.95, u)
    c = blood(c * 1, g * [0.3, 1, 1], sm * 0.8, seed=46, scale=260)
    return c
paint(blade, blade_c, edge=0xf8fbff)
give(blade, M_STEEL)

# the bolster: the handle's section flowing into the blade's heel
B0, B1 = -0.016, 0.006
def bsec(x):
    k = smooth(B0, B1, x)
    zc = 0.0055 + (0.018 - 0.0055) * k
    hz = 0.0118 + (0.0228 - 0.0118) * k
    hy = 0.0074 + (0.0013 - 0.0074) * k ** 0.7
    return ellipse(hy, hz, 28, cz=zc, sq=2.8 + 1.5 * k)
bol = loft('bolster', np.linspace(B0, B1, 20), bsec)
shade(bol)
paint(bol, lambda g, n: hexmix(0xaab4bc, 0xd0d8de, smooth(-0.5, 0.5, nz(g * [0.2, 1, 1], 400, 11))), edge=0xffffff)
give(bol, M_CHROME)

# the handle: acetal scales either side of the tang
H0, H1 = -0.128, B0 + 0.002
def hz(x):
    u = (x - H0) / (H1 - H0)
    return 0.0112 + 0.0016 * math.sin(u * math.pi) * smooth(0.0, 0.4, u) + 0.0024 * smooth(0.14, 0.0, u)
def hy(x):
    u = (x - H0) / (H1 - H0)
    return 0.0072 + 0.0011 * math.sin(u * math.pi) - 0.0004 * smooth(0.8, 1.0, u)
def zc(x):
    u = (x - H0) / (H1 - H0)
    return 0.0055 + 0.0012 * smooth(0.3, 0.0, u)
scales = handle_loft('scales', H0, H1, hz, hy, zc, n=48, nsec=22, sq=2.4, round_end=0.005)
def scale_c(g, n):
    c = hexmix(0x121416, 0x1e2124, smooth(-0.5, 0.5, nz(g * [0.3, 1, 1], 500, 13)))
    scr = smooth(0.8, 0.9, nz(g * [3, 1, 0.3], 700, 14)) * 0.3
    return c + (C(0x3a3e42) - c) * scr[:, None]
paint(scales, scale_c, edge=0x40464a)
give(scales, M_PLASTIC)
# the tang showing round the scales' edge: a thin steel band a hair proud of the outline
tang = handle_loft('tang', H0 + 0.0008, H1 + 0.001, lambda x: hz(x) + 0.0003, lambda x: 0.0012, zc, n=60, nsec=20, sq=6, round_end=0.0045)
shade(tang, sharp=math.radians(50))
paint(tang, lambda g, n: hexmix(0x8c969e, 0xb4bec4, smooth(-0.5, 0.5, nz(g, 600, 15))), edge=0xe0e6ea)
give(tang, M_STEEL)

rv = []
for i, x in enumerate((-0.108, -0.072, -0.036)):
    for s_ in (1, -1):
        rv.append(rivet('rv', x, s_ * (hy(x) * 0.985), zc(x), 0.0032 if i != 1 else 0.0038, up=s_, h=0.0004, ring=(i == 1)))
rv = join(rv, 'rivets')
shade(rv, sharp=math.radians(50))
paint(rv, lambda g, n: hexmix(0xa8b0b6, 0xdce2e6, smooth(0.3, 0.95, np.abs(n[:, 1]))), edge=0xffffff)
give(rv, M_CHROME)

m = join([blade, bol, scales, tang, rv], 'main')
budget(m)
ground([m])
finish([m], 512, 256, 'knife_kitchen', angle=70)
