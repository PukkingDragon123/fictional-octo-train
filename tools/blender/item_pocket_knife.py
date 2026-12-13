"""The pocket knife (item 'pocket_knife'): a slipjoint folder lying open. A carbon-steel drop-point blade gone grey
with patina, a bright honed edge, a nail nick near the spine, the round tang turning in the pivot; nickel-silver
bolsters at both ends, the pivot pin domed in the front one; jigged bone scales, amber-brown with dark pits worn
smooth where the thumb rests, a little oval shield inlaid; brass liners and the steel backspring layered along the
edges. Item frame: blade flat in the floor plane, edge toward +z, handle at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
H0, H1 = -0.092, 0.0
def hz(x):
    u = (x - H0) / (H1 - H0)
    return 0.0082 + 0.0008 * math.sin(u * math.pi) + 0.0006 * smooth(0.1, 0.0, u)
def hy(x):
    u = (x - H0) / (H1 - H0)
    return 0.0056 + 0.0004 * math.sin(u * math.pi)
def zc(x):
    u = (x - H0) / (H1 - H0)
    return 0.0012 * math.sin(u * math.pi) - 0.0006 * u            # a gentle banana curve

# the blade: from the pivot (x ~ -0.008) out to the point
X0, X1 = -0.010, 0.074
def tt(x): return (x - X0) / (X1 - X0)
def spine(x):
    t = tt(x)
    return -0.0072 + 0.0085 * np.clip((t - 0.6) / 0.4, 0, 1) ** 1.8
def edge(x):
    t = tt(x)
    tip = -0.0072 + 0.0085
    b = np.clip((t - 0.5) / 0.5, 0, 1)
    base = 0.0098 - 0.0016 * smooth(0.18, 0.05, t)                  # the unsharpened ricasso steps in a little
    return base - (base - tip) * b ** 1.5
def thick(u, x):
    t = tt(x)
    T0 = 0.0026 * (1 - 0.45 * t) if t > 0.15 else 0.0032
    return T0 * (1 - smooth(0.45, 0.94, u) * 0.82) * (1 - smooth(0.94, 1.0, u) * 0.6) + 0.0002
blade = blade_mesh('blade', X0, X1 - 0.0006, spine, edge, thick, nx=60,
                   us=np.r_[np.linspace(0, 0.45, 5), np.linspace(0.52, 0.94, 6), np.linspace(0.96, 1.0, 3)], sharp=26)
def nick(g, n):                                                     # the nail nick: a crescent pressed in the top flat
    d = np.hypot((g[:, 0] - 0.016) / 0.0016, (g[:, 2] + 0.0034) / 0.0055)
    on = (n[:, 1] > 0.5) * smooth(1.0, 0.6, d)
    return -0.0005 * on
displace(blade, nick)
shade(blade, sharp=math.radians(26))
def blade_c(g, n):
    u = blade_u(g, spine, edge)
    c = steel_col(g, u, bev=0.94, flats=(0x6a7076, 0x868c90), bright=(0xc8d0d6, 0xe8eef2), rust=0.5, seed=5)
    pat = smooth(-0.2, 0.6, nz(g, 180, 6, 2)) * 0.45                   # carbon-steel patina: grey-blue and brown clouds
    c = c + (hexmix(0x4a4e54, 0x5e5044, smooth(-0.5, 0.5, nz(g, 90, 7))) - c) * (pat * smooth(0.95, 0.85, u))[:, None]
    d = np.hypot((g[:, 0] - 0.016) / 0.0016, (g[:, 2] + 0.0034) / 0.0055)
    c = c * (1 - 0.45 * smooth(1.0, 0.7, d))[:, None]
    return c
paint(blade, blade_c, edge=0xf0f4f8)
give(blade, M_STEEL)

# the layers along the handle: brass liners either side of the steel spring
liners = []
for cy in (0.0031, -0.0031):
    liners.append(band('liner', H0 + 0.0006, H1 - 0.0012, lambda x: hz(x) + 0.00025, 0.00085, zc, cy=cy, n=36, nsec=14))
liner = join(liners, 'liners')
shade(liner, sharp=math.radians(50))
paint(liner, lambda g, n: hexmix(0x9a7a3a, 0xc8a456, smooth(-0.5, 0.5, nz(g, 600, 20))), edge=0xf0d890)
give(liner, M_BRASS)
spring = band('spring', H0 + 0.001, H1 - 0.002, lambda x: hz(x) + 0.0001, 0.0021, zc, n=36, nsec=14)
shade(spring, sharp=math.radians(50))
paint(spring, lambda g, n: hexmix(0x4a5056, 0x6e747a, smooth(-0.5, 0.5, nz(g, 500, 21))), edge=0xb8c0c6)
give(spring, M_BLACKOX)

# the bone scales (the bolsters cover their ends)
S0, S1 = H0 + 0.010, H1 - 0.013
scales = []
for s_ in (1, -1):
    def sec(x, s_=s_):
        pts = ellipse(hy(x) - 0.0021, hz(x) - 0.0003, 26, cz=zc(x), sq=2.3)
        return [(0.0021 * s_ + (abs(p[0]) * s_ if p[0] * s_ > 0 else p[0] * 0.08), p[1]) for p in pts]
    sc = loft('scale', np.linspace(S0, S1, 44), sec)
    scales.append(sc)
scale = join(scales, 'scales')
def jig(g, n):                                                     # jigging: rows of elongated pits, worn at the thumb
    q = g * [0.45, 1, 1]
    pits = smooth(0.25, 0.55, nz(q, 520, 30)) * smooth(0.2, 0.5, nz(q, 900, 31) + 0.3)
    worn = np.exp(-((g[:, 0] + 0.03) / 0.012) ** 2)
    side = smooth(0.4, 0.8, np.abs(n[:, 1]))
    return -0.00045 * pits * side * (1 - 0.7 * worn)
displace(scale, jig)
shade(scale)
def bone(g, n):
    q = g * [0.45, 1, 1]
    pits = smooth(0.25, 0.55, nz(q, 520, 30)) * smooth(0.2, 0.5, nz(q, 900, 31) + 0.3)
    c = hexmix(0x6e4020, 0x9a6634, smooth(-0.6, 0.6, nz(g * [0.2, 1, 1], 300, 32)))
    c = c + (C(0x24140a) - c) * (pits * 0.9)[:, None]
    worn = np.exp(-((g[:, 0] + 0.03) / 0.014) ** 2)
    c = c + (C(0xb88a52) - c) * (worn * 0.3)[:, None]
    sh = ((g[:, 0] + 0.046) / 0.006) ** 2 + ((g[:, 2] - zc(-0.046)) / 0.0032) ** 2   # the shield
    c = np.where((sh < 1)[:, None], hexmix(0xb8bcbe, 0xe0e4e4, 0.5 + 0.5 * n[:, 1] ** 2), c)
    return c
paint(scale, bone, edge=0xe0c08a)
give(scale, material('pk_bone', grain=(700, 0.08), ao=(0.003, 0.6), wear=(0.53, 0.6, 0.4), surf='organic'))

# the bolsters: nickel silver, the front one carrying the domed pivot
bols = []
for (a, b) in ((H1 - 0.0145, H1), (H0, H0 + 0.0112)):
    def bs(x, a=a, b=b):
        k = 1.0
        if b == H1:
            k = 1 - 0.18 * smooth(b - 0.004, b, x)
        else:
            k = math.sqrt(max(0.0, 1 - ((a + 0.004 - x) / 0.004) ** 2)) * 0.75 + 0.25 if x < a + 0.004 else 1
        return ellipse(hy(x) + 0.0002, (hz(x) + 0.00035) * k, 28, cz=zc(x), sq=2.6)
    xs = np.linspace(a, b, 16) if b == H1 else np.r_[np.linspace(a, a + 0.004, 6), np.linspace(a + 0.005, b, 8)]
    bols.append(loft('bol', xs, bs))
pins = []
for x, r in ((-0.0075, 0.0021), (H0 + 0.006, 0.0016), (-0.046, 0.0011)):
    for s_ in (1, -1):
        pins.append(rivet('pin', x, s_ * (hy(x) + 0.0001), zc(x) - (0.0035 if x == -0.0075 else 0), r, up=s_, h=0.00035))
bol = join(bols + pins, 'bolsters')
shade(bol, sharp=math.radians(40))
paint(bol, lambda g, n: hexmix(0x9aa0a2, 0xc8ccce, smooth(-0.5, 0.5, nz(g * [0.3, 1, 1], 500, 33))), edge=0xf0f2f2)
give(bol, M_CHROME)

m = join([blade, liner, spring, scale, bol], 'main')
budget(m)
ground([m])
finish([m], 512, 192, 'pocket_knife', angle=70)
