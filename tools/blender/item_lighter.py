"""The lighter (item 'lighter'): a disposable flint lighter lying on its side. A red translucent oval body, the
butane inside showing as a darker band with a bright meniscus and the white wick tube through it; a moulded
white base; a chrome wind hood with a row of round vents, crimped round the shoulder; a knurled steel spark wheel
between two ribbed thumb rims; the black gas lever under it; dirt in the seams, the hood smudged.
Item frame: lying on its wide face, the long axis along x (base at -x, the hood at +x)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
B0, B1 = -0.040, 0.020
def hz(x):
    u = (x - B0) / (B1 - B0)
    return 0.0124 + 0.0003 * math.sin(u * math.pi)
def hy(x): return 0.0066
zc = lambda x: 0.0
body = handle_loft('body', B0, B1, hz, hy, zc, n=40, nsec=32, sq=2.4, round_end=0.0018)
shade(body)
LEVEL = 0.003                                         # the liquid line (y: it lies on its side, the fuel pools low)
def bcol(g, n):
    x = g[:, 0]
    gas = hexmix(0x9a140e, 0xb4201a, smooth(-0.5, 0.5, nz(g, 300, 90)))
    liq = hexmix(0x5e0c08, 0x7a140e, smooth(-0.5, 0.5, nz(g, 300, 91)))
    lv = smooth(LEVEL + 0.0006, LEVEL - 0.0006, g[:, 1] + 0.004 * smooth(0.6, 1.0, n[:, 1]))
    c = gas + (liq - gas) * lv[:, None]
    men = np.exp(-((g[:, 1] - LEVEL) / 0.0006) ** 2) * (np.abs(n[:, 1]) < 0.7)
    c = c + (C(0xe87060) - c) * (men * 0.5)[:, None]
    wick = (np.abs(g[:, 2] - 0.004) < 0.0011) * (n[:, 1] > 0.6) * (x > -0.034)
    c = c + (C(0xd8b0a8) - c) * (wick * 0.4)[:, None]
    base = x < B0 + 0.0045
    c = np.where(base[:, None], hexmix(0xc4c0b8, 0xd8d4cc, 0.5 + 0.3 * nz(g, 400, 92)), c)
    seam = np.exp(-((x - (B0 + 0.0045)) / 0.0003) ** 2) + np.exp(-((x - (B1 - 0.0008)) / 0.0004) ** 2)
    return c * (1 - 0.5 * np.clip(seam, 0, 1))[:, None]
paint(body, bcol, edge=0xff9080)
give(body, M_PLASTIC)
# the shoulder (black plastic) carrying the burner, the lever and the wheel
sh = handle_loft('shoulder', B1 - 0.001, B1 + 0.005, lambda x: 0.0122, lambda x: 0.0062, zc, n=4, nsec=28, sq=3.0, round_end=0.0006)
lever = box('lever', (B1 + 0.0068, 0, -0.0062), (0.006, 0.0094, 0.0108), bevel=0.0012, segs=2)
def lrib(g, n):
    return 0.0003 * smooth(0.5, 0.9, n[:, 0]) * smooth(0.3, 0.7, np.sin(g[:, 2] * 2 * math.pi / 0.0016) ** 2)
dense(lever, 0.0012); displace(lever, lrib)
blk = join([sh, lever], 'black')
shade(blk, sharp=math.radians(45))
paint(blk, lambda g, n: hexmix(0x141516, 0x26282a, smooth(-0.5, 0.5, nz(g, 600, 93))), edge=0x505458)
give(blk, M_PLASTIC)
# the hood: a chrome shell over the burner, open toward the wheel, vents on top
hood = box('hood', (B1 + 0.0105, 0, 0.0045), (0.0135, 0.0118, 0.0142), bevel=0.0016, segs=3)
inner = box('in', (B1 + 0.0095, 0, 0.0005), (0.0135, 0.0102, 0.0142), bevel=0.001, segs=2)
dense(hood, 0.002); boolean(hood, inner)
for k in range(5):
    v = cyl('vent', (B1 + 0.0176, 0, 0.0002 + k * 0.0024), 0.00075, 0.02, 10, axis='y')
    boolean(hood, v)
burner = cyl('burner', (B1 + 0.0072, 0, 0.0045), 0.0016, 0.006, 12, axis='x')
crimp = band('crimp', B1 - 0.0016, B1 + 0.0016, lambda x: 0.0127, 0.0068, zc, n=3, nsec=28, sq=2.4, round_end=0.0003)
hd = join([hood, burner, crimp], 'hood')
shade(hd, sharp=math.radians(40))
def hcol(g, n):
    c = hexmix(0x5e666a, 0x9aa2a6, smooth(-0.2, 0.9, np.abs(n[:, 1]) + 0.2 * nz(g, 700, 94)))
    smudge = smooth(0.4, 0.8, nz(g, 260, 95)) * 0.35
    return c + (C(0x5a5a58) - c) * smudge[:, None]
paint(hd, hcol, edge=0xffffff)
give(hd, M_CHROME)
# the spark wheel: knurled steel between two ribbed rims, its axle across the thickness (y)
wh = cyl('wheel', (B1 + 0.0118, 0, -0.0058), 0.0046, 0.0036, 28, axis='y')
def knr(g, n):
    a = np.arctan2(g[:, 2] + 0.0058, g[:, 0] - (B1 + 0.0118))
    side = smooth(0.5, 0.2, np.abs(n[:, 1]))
    return -0.00035 * side * smooth(0.3, 0.7, np.sin(a * 22) ** 2)
displace(wh, knr)
rims = [cyl('rim', (B1 + 0.0118, s_ * 0.0034, -0.0058), 0.0049, 0.0026, 28, axis='y') for s_ in (1, -1)]
for r in rims: displace(r, lambda g, n: -0.0003 * smooth(0.5, 0.2, np.abs(n[:, 1])) * smooth(0.3, 0.7, np.sin(np.arctan2(g[:, 2] + 0.0058, g[:, 0] - (B1 + 0.0118)) * 30) ** 2))
whl = join([wh] + rims, 'wheel')
shade(whl, sharp=math.radians(40))
paint(whl, lambda g, n: hexmix(0x5a6268, 0x9aa2a8, smooth(0.0, 0.9, np.abs(n[:, 1]))), edge=0xd8dee2)
give(whl, M_STEEL)
m = join([body, blk, hd, whl], 'main')
xform(m, S(1.12))
ground([m])
finish([m], 384, 128, 'lighter', angle=70)
