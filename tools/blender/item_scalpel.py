"""The scalpel (item 'scalpel'): a No. 3 stainless handle with a No. 10 carbon blade, lying flat. The handle a
flat bar with a long ribbed grip, a smooth taper back to a rounded end, a scale engraved along one edge; the
blade-fitting tongue with its raised guide rails at the front; the blade's curved belly honed bright, its slot
showing dark over the fitting, a smear of dried blood at the edge. Item frame: flat in the floor plane, edge toward
+z, handle at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
H0, H1 = -0.075, 0.043
def hz(x):
    u = (x - H0) / (H1 - H0)
    return 0.0036 + 0.0006 * smooth(0.0, 0.35, u) - 0.0011 * smooth(0.82, 1.0, u)
def hy(x):
    u = (x - H0) / (H1 - H0)
    return 0.0011 + 0.0002 * smooth(0.3, 0.6, u)
zc = lambda x: 0.0
hd = handle_loft('handle', H0, H1, hz, hy, zc, n=150, nsec=20, sq=5.5, round_end=0.0034)
def ribs(g, n):
    x = g[:, 0]
    on = smooth(-0.005, 0.0, x) * smooth(0.036, 0.031, x) * smooth(0.5, 0.9, np.abs(n[:, 1]))
    return -0.00028 * on * smooth(0.3, 0.8, np.sin(x * 2 * math.pi / 0.003) ** 2)
displace(hd, ribs)
shade(hd, sharp=math.radians(40))
def hcol(g, n):
    c = hexmix(0x7e888e, 0x9ca4aa, smooth(-0.5, 0.5, nz(g * [0.05, 1, 1], 500, 60)))
    x = g[:, 0]
    rib = smooth(-0.005, 0.0, x) * smooth(0.036, 0.031, x) * smooth(0.3, 0.8, np.sin(x * 2 * math.pi / 0.003) ** 2)
    c = c * (1 - 0.35 * rib)[:, None]
    return c
paint(hd, hcol, edge=0xeef2f4)
give(hd, M_CHROME)
# the fitting: a thinner tongue with two guide rails
tongue = box('tongue', (0.051, 0, 0), (0.017, 0.0016, 0.0042), bevel=0.0004, segs=1)
rails = [box('rail', (0.0505, s_ * 0.0009, 0.0), (0.012, 0.0006, 0.0011), bevel=0.0002, segs=1) for s_ in (1, -1)]
fit = dense(join([tongue] + rails, 'fitting'), 0.002)
shade(fit, sharp=math.radians(40))
paint(fit, lambda g, n: hexmix(0x7c868c, 0xa8b0b6, smooth(-0.5, 0.5, nz(g, 900, 61))), edge=0xe0e6ea)
give(fit, M_STEEL)
# the blade: a curved belly to a point, the back straight
X0, X1 = 0.041, 0.083
def spine(x):
    t = (x - X0) / (X1 - X0)
    return -0.0026 + 0.0012 * np.clip((t - 0.7) / 0.3, 0, 1) ** 2
def edge(x):
    t = (x - X0) / (X1 - X0)
    base = 0.0012 + 0.0046 * math.sin(min(1.0, t / 0.42) * math.pi / 2)
    b = np.clip((t - 0.42) / 0.58, 0, 1)
    return base - (base - spine(X1)) * b ** 1.7
def thick(u, x): return 0.0004 * (1 - smooth(0.7, 1.0, u) * 0.75) + 0.00008
blade = blade_mesh('blade', X0, X1 - 0.0003, spine, edge, thick, nx=48, us=np.r_[np.linspace(0, 0.7, 5), np.linspace(0.78, 1, 4)], sharp=30)
xform(blade, T(0, 0.0012, 0))
def bcol(g, n):
    u = blade_u(g, spine, edge)
    c = steel_col(g, u, bev=0.72, flats=(0x8c949a, 0xa4acb2), bright=(0xd8e0e4, 0xf4f8fa), seed=62)
    sl = (np.abs(g[:, 2] + 0.0006) < 0.0007) * (g[:, 0] < 0.056)                 # the slot over the fitting
    c = c * (1 - 0.6 * sl)[:, None]
    sm = smooth(0.6, 0.95, u) * smooth(0.055, 0.07, g[:, 0])
    return blood(c, g * [0.4, 1, 1], sm * 0.8, seed=63, scale=1200)
paint(blade, bcol, edge=0xffffff)
give(blade, M_STEEL)
m = join([hd, fit, blade], 'main')
ground([m])
finish([m], 384, 128, 'scalpel', angle=70)
