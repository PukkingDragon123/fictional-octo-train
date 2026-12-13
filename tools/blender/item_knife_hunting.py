"""The hunting knife (item 'knife_hunting'): a full-tang clip-point knife lying flat. A satin stainless blade with a
long fuller, a concave clip with a ground false edge, a bright honed edge and a belly turning up to the point; old
blood dried in the fuller and along the edge. A brass double guard with ball ends; a stacked-leather handle, its
washers in slightly different browns, worn dark and glossy where the hand closes, with red fibre and aluminium
spacers at each end; a brushed aluminium pommel with a brass spacer and a domed peen nut. Item frame: blade flat in
the floor plane, edge toward +z, handle at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
X0, X1 = 0.002, 0.148
def tt(x): return (x - X0) / (X1 - X0)
CLIP = 0.62
def spine(x):
    t = tt(x)
    c = np.clip((t - CLIP) / (1 - CLIP), 0, 1)
    return -0.0105 + 0.0118 * (math.sin(c * math.pi / 2) ** 1.3 if c > 0 else 0)   # the concave clip
def edge(x):
    t = tt(x)
    tip = -0.0105 + 0.0118
    b = np.clip((t - 0.55) / 0.45, 0, 1)
    return 0.0165 - (0.0165 - tip) * b ** 1.7 + 0.0008 * smooth(0.08, 0.0, t)
def thick(u, x):
    t = tt(x)
    T0 = 0.0042 * (1 - 0.5 * t)
    c = np.clip((t - CLIP) / (1 - CLIP), 0, 1)
    th = T0 * (1 - smooth(0.55, 0.95, u) * 0.85) * (1 - smooth(0.95, 1.0, u) * 0.6)
    th *= 1 - 0.7 * smooth(0.25, 0.0, u) * (c > 0) * smooth(0.0, 0.2, c)   # the false edge
    f = math.exp(-((u - 0.27) / 0.07) ** 2) * smooth(0.06, 0.1, t) * smooth(0.6, 0.52, t)        # the fuller
    th -= T0 * 0.42 * f
    return th + 0.0002
us = np.r_[np.linspace(0, 0.14, 3), np.linspace(0.17, 0.38, 8), np.linspace(0.44, 0.94, 6), np.linspace(0.96, 1.0, 3)]
blade = blade_mesh('blade', X0 - 0.004, X1 - 0.0006, spine, edge, thick, nx=84, us=us, sharp=24)
def blade_c(g, n):
    u = blade_u(g, spine, edge)
    t = (g[:, 0] - X0) / (X1 - X0)
    c = steel_col(g, u, bev=0.94, flats=(0x96a0a8, 0xb4bec4), bright=(0xd4dce2, 0xf0f4f6), seed=7)
    clip = (t > CLIP) * smooth(0.2, 0.05, u)
    c = c + (hexmix(0xc8d0d6, 0xe4eaee, 0.5) - c) * clip[:, None]
    ful = np.exp(-((u - 0.27) / 0.06) ** 2) * smooth(0.06, 0.1, t) * smooth(0.6, 0.52, t)
    c = c * (1 - 0.18 * ful)[:, None]
    bl = ful * smooth(0.0, 0.5, nz(g, 200, 50) + 0.4) * 0.9 + smooth(0.85, 0.97, u) * smooth(0.25, 0.6, t) * 0.5
    return blood(c, g * [0.35, 1, 1], bl, seed=51, scale=300)
paint(blade, blade_c, edge=0xf8fbff)
give(blade, M_STEEL)

# the guard: a brass bar across the blade's root with ball ends, swept along z
gp = [np.array((-0.0005, 0, z)) for z in np.linspace(-0.0185, 0.0235, 40)]
def gsec(t):
    z = -0.0185 + t * 0.042
    e = max(smooth(-0.0135, -0.0185, z), smooth(0.0185, 0.0235, z))
    r = 0.0026 + 0.0022 * math.sin(min(1, e * 1.25) * math.pi * 0.62)
    if t < 0.03 or t > 0.97:
        r *= 0.55
    return ellipse(0.0032 + r * 0.25, r + 0.0018 * (1 - e), 18, sq=2.2)
guard = sweep('guard', None, gsec, path=gp, up=(0, 1, 0))
shade(guard)
paint(guard, lambda g, n: hexmix(0x9a7432, 0xd0a84e, smooth(-0.3, 0.9, n[:, 1] ** 2 + 0.3 * nz(g, 400, 52))), edge=0xf4dc96)
give(guard, M_BRASS)

# the handle: stacked leather washers between spacers
H0, H1 = -0.112, -0.004
def hz(x):
    u = (x - H0) / (H1 - H0)
    return 0.0108 + 0.0014 * math.sin(u * math.pi) - 0.0012 * smooth(0.75, 1.0, u) + 0.0006 * smooth(0.15, 0.0, u)
def hy(x):
    u = (x - H0) / (H1 - H0)
    return 0.0094 + 0.0010 * math.sin(u * math.pi) - 0.0014 * smooth(0.8, 1.0, u)
zc = lambda x: 0.0025
WS = 0.0042
SP = [(-0.009, 0.0012, 0x8a1a12), (-0.0102, 0.0012, 0xb0b6ba), (-0.0114, 0.0010, 0x111111)]   # front spacers
L0, L1 = -0.1, -0.0128
def hdisp(g, n):
    x = g[:, 0]
    k = ((x - L0) / WS) % 1.0
    groove = np.exp(-(np.minimum(k, 1 - k) / 0.08) ** 2) * (x > L0) * (x < L1)
    return -0.00035 * groove + 0.00012 * nz(g, 900, 53)
hd = handle_loft('handle', -0.101, H1, hz, hy, zc, n=110, nsec=22, sq=2.3, round_end=0.0005)
displace(hd, hdisp)
shade(hd)
def hcol(g, n):
    x = g[:, 0]
    idx = np.floor((x - L0) / WS)
    tone = np.sin(idx * 12.9898) * 43758.5453; tone = tone - np.floor(tone)
    c = hexmix(0x5a3a22, 0x8a5e38, tone * 0.8 + 0.1 * nz(g, 300, 54))
    k = ((x - L0) / WS) % 1.0
    c = c * (1 - 0.35 * np.exp(-(np.minimum(k, 1 - k) / 0.1) ** 2))[:, None]
    grip = np.exp(-((x + 0.055) / 0.03) ** 2) * smooth(0.3, 0.9, np.abs(n[:, 2]) + 0.4)
    c = c + (C(0x2e1c10) - c) * (grip * 0.45)[:, None]
    for (x0, w, col) in SP:
        c = np.where(((x < x0 + w / 2) & (x > x0 - w / 2) & (x > L1 - 0.001))[:, None], np.tile(np.array(srgb(col)), (len(g), 1)), c)
    for (x0, w, col) in ((-0.1006, 0.0012, 0x8a1a12),):
        c = np.where(((x < x0 + w / 2) & (x > x0 - w / 2))[:, None], np.tile(np.array(srgb(col)), (len(g), 1)), c)
    return c
paint(hd, hcol, edge=0x9a7048)
give(hd, material('hk_leather', grain=(600, 0.1), ao=(0.003, 0.6), wear=(0.53, 0.6, 0.35), surf='leather'))

# the pommel: brass spacer, aluminium cap rounded off, the peen nut
pm = handle_loft('pommel', -0.121, -0.1006, lambda x: hz(x) * (0.92 + 0.08 * smooth(-0.121, -0.112, x)), lambda x: hy(x) * (0.9 + 0.1 * smooth(-0.121, -0.112, x)), zc, n=14, nsec=24, sq=2.6, round_end=0.0055)
nut = lathe('nut', [(0, -0.001), (0.0032, -0.001), (0.0032, 0.0006), (0.0024, 0.0013), (0, 0.0016)], 12)
xform(nut, M(T(-0.1212, 0, 0.0025), RZ(math.pi / 2)))
pm = join([pm, nut], 'pommel')
shade(pm, sharp=math.radians(45))
def pcol(g, n):
    c = hexmix(0x9aa2a8, 0xc4cacd, smooth(-0.5, 0.5, nz(g * [1, 0.2, 0.2], 600, 55)))
    br = (g[:, 0] > -0.1034) * (g[:, 0] < -0.1016)
    c = np.where(br[:, None], hexmix(0xa07a36, 0xd0a850, 0.5 + 0.5 * n[:, 1]), c)
    return c
paint(pm, pcol, edge=0xeef0f2)
give(pm, M_ALU)

m = join([blade, guard, hd, pm], 'main')
budget(m)
ground([m])
finish([m], 512, 256, 'knife_hunting', angle=70)
