"""Hand lights (items candle, lantern, torch, glowstick).
candle: an enamel chamberstick (white enamel, blue rim, chipped to black iron) holding a burnt-down ivory candle
  with drips down its side, a melted pool and a blackened wick; standing.
lantern: a camping lantern: a moulded green base with a rubber foot ring, a frosted ribbed globe with the LED
  stem inside, a vented top cap and a folding steel bail; standing.
torch: a stick torch: a split ash staff, its head wrapped in pitch-soaked rag bound with wire, charred.
glowstick: a snapped light stick: a frosted tube of glowing fluid, the end caps and the hanging loop."""
from ikit import *


def build_candle(key, enamel=0xe8e4da, rim=0x2a4a8a, wax=0xeee2c4):
    reset(24)
    imats(globals())
    # the dish: a shallow lathe with a rolled rim and a socket cup in the middle
    prof = [(0.0, 0.0), (0.05, 0.0), (0.056, 0.003), (0.058, 0.009), (0.0585, 0.011), (0.0555, 0.0115), (0.053, 0.006), (0.047, 0.0035),
            (0.022, 0.0035), (0.021, 0.006), (0.0215, 0.022), (0.0235, 0.024), (0.0225, 0.0255), (0.0185, 0.024), (0.0, 0.024)]
    dish = lathe('dish', prof, 48)
    # the ring handle out to the side (+x)
    ring = loop_ring('ring', 0.068, 0.0, 0.016, 0.014, 0.0035, 0.0028, n=28, m=10, y=0.007)
    dish = join([dish, ring], 'dish')
    dense(dish, 0.006)
    shade(dish, sharp=math.radians(50))
    def dcol(g, n):
        r = np.hypot(g[:, 0], g[:, 2])
        c = hexmix(enamel, enamel, 0) * (0.9 + 0.1 * nz(g, 300, 1)[:, None])
        c = mixc(c, rim, ((r > 0.0535) & (r < 0.062)) | ((g[:, 0] > 0.05) & (r > 0.06)) | (g[:, 1] > 0.0225))
        chip = smooth(0.62, 0.7, nz(g, 160, 2)) * (smooth(0.05, 0.058, r) + 0.5 * (g[:, 1] > 0.02))
        return mixc(c, 0x1c1c20, np.clip(chip, 0, 1))
    paint(dish, dcol, edge=0x202024)
    give(dish, material(key + '_dish', grain=(500, 0.04), ao=(0.004, 0.55), wear=(0.52, 0.58, 0.9), surf='ceramic'))
    # the candle stub: a lathe with a sunken melted top, drips running down its side
    H = 0.07
    cp = [(0.0, 0.012), (0.0175, 0.012), (0.0178, 0.02), (0.0178, 0.012 + H - 0.006), (0.0172, 0.012 + H - 0.002), (0.0162, 0.012 + H - 0.0005), (0.012, 0.012 + H - 0.004), (0.004, 0.012 + H - 0.006), (0.0, 0.012 + H - 0.006)]
    cd = lathe('candle', cp, 40)
    dense(cd, 0.003)
    def drips(g, n):
        a = np.arctan2(g[:, 2], g[:, 0])
        d = np.zeros(len(g))
        for k, (a0, ln) in enumerate([(0.4, 0.035), (1.9, 0.022), (3.1, 0.05), (4.4, 0.03), (5.5, 0.016)]):
            da = np.angle(np.exp(1j * (a - a0)))
            w = np.exp(-(da / 0.16) ** 2)
            top = 0.012 + H - 0.004
            run = smooth(top - ln - 0.004, top - ln, g[:, 1]) * smooth(top + 0.002, top - 0.004, g[:, 1]) * 0 + (g[:, 1] > top - ln) * 1.0
            bulb = np.exp(-((g[:, 1] - (top - ln)) / 0.003) ** 2) * 0.8
            d += w * (run * 0.0011 + bulb * 0.0012)
        side = (np.abs(n[:, 1]) < 0.7)
        return d * side
    displace(cd, drips)
    shade(cd)
    def ccol(g, n):
        c = hexmix(wax, wax, 0) * (0.92 + 0.08 * nz(g, 400, 3)[:, None])
        c = mixc(c, 0xc8b48c, smooth(0.012 + H - 0.003, 0.012 + H - 0.006, g[:, 1]) * (np.hypot(g[:, 0], g[:, 2]) < 0.013) * 0.6)
        return mixc(c, 0x6a5a40, smooth(0.5, 0.8, nz(g, 120, 4)) * 0.15)
    paint(cd, ccol, edge=0xfff4dc)
    give(cd, material(key + '_wax', grain=(400, 0.05), ao=(0.003, 0.45), surf='organic'))
    wk = skin_tube('wick', [(0.0, 0.012 + H - 0.0065, 0.0), (0.0005, 0.012 + H + 0.004, 0.0), (0.0025, 0.012 + H + 0.0075, 0.001)], [0.0011, 0.001, 0.0008], sub=1)
    hardi(wk, M_RUBBER, lambda g, n: hexmix(0x141414, 0x2a2420, smooth(0.012 + H + 0.004, 0.012 + H, g[:, 1])))
    m = join([dish, cd, wk], 'main')
    budget(m)
    ground([m])
    finish([m], 384, 128, key, angle=60)


def build_lantern(key, body=0x2e6a3a, trim=0x1c1e20):
    reset(24)
    imats(globals())
    base = lathe('base', [(0.0, 0.0), (0.017, 0.0), (0.034, 0.0), (0.05, 0.0), (0.054, 0.004), (0.055, 0.03), (0.052, 0.036), (0.046, 0.04), (0.023, 0.04), (0.0, 0.04)], 40)
    dense(base, 0.012)
    displace(base, lambda g, n: -0.0012 * smooth(0.6, 0.9, np.cos(np.arctan2(g[:, 2], g[:, 0]) * 10)) * smooth(0.008, 0.012, g[:, 1]) * smooth(0.028, 0.024, g[:, 1]))
    shade(base)
    paint(base, lambda g, n: mixc(hexmix(body, body, 0) * (0.85 + 0.2 * np.clip(n[:, 1], 0, 1))[:, None], trim, (g[:, 1] < 0.005) * 1.0), edge=0x8ab890)
    give(base, M_PLASTIC)
    # the globe: frosted, ribbed, bulging a little; the LED stem inside shows as a bright column
    gl = lathe('globe', [(0.0, 0.039), (0.02, 0.039), (0.04, 0.039), (0.043, 0.05), (0.045, 0.085), (0.043, 0.12), (0.039, 0.132), (0.02, 0.132), (0.0, 0.132)], 40)
    dense(gl, 0.011)
    displace(gl, lambda g, n: 0.0008 * smooth(0.5, 1.0, np.cos(np.arctan2(g[:, 2], g[:, 0]) * 16)) * (np.abs(n[:, 1]) < 0.6))
    shade(gl)
    def gcol(g, n):
        a = np.arctan2(g[:, 2], g[:, 0])
        c = hexmix(0xe8e4d4, 0xfff4d8, 0.5 + 0.5 * np.cos(a * 16))
        return mixc(c, 0xfff8e8, np.exp(-((a - 1.2) / 0.5) ** 2) * 0.6)
    paint(gl, gcol, edge=0xffffff)
    give(gl, material(key + '_globe', grain=(800, 0.03), ao=(0.003, 0.3), surf='glow'))
    cap = lathe('cap', [(0.0, 0.13), (0.022, 0.13), (0.044, 0.13), (0.047, 0.134), (0.046, 0.142), (0.03, 0.156), (0.014, 0.16), (0.0, 0.16)], 40)
    dense(cap, 0.01)
    displace(cap, lambda g, n: -0.0012 * smooth(0.5, 0.9, np.cos(np.arctan2(g[:, 2], g[:, 0]) * 12)) * smooth(0.143, 0.146, g[:, 1]) * smooth(0.153, 0.15, g[:, 1]))
    shade(cap)
    paint(cap, lambda g, n: hexmix(body, body, 0) * (0.8 + 0.3 * np.clip(n[:, 1], 0, 1))[:, None] * (1 - 0.6 * (np.cos(np.arctan2(g[:, 2], g[:, 0]) * 12) > 0.5) * smooth(0.143, 0.146, g[:, 1]) * smooth(0.153, 0.15, g[:, 1]))[:, None], edge=0x8ab890)
    give(cap, M_PLASTIC)
    # the bail: a steel wire hoop folded down to one side, through two lugs
    pts = [(-0.047, 0.15, 0.0), (-0.052, 0.17, 0.0), (-0.03, 0.205, 0.0), (0.0, 0.215, 0.0), (0.03, 0.205, 0.0), (0.052, 0.17, 0.0), (0.047, 0.15, 0.0)]
    bail = skin_tube('bail', pts, [0.0022] * len(pts), sub=1)
    xform(bail, M(T(0, 0.15, 0), RX(math.radians(-62)), T(0, -0.15, 0)))
    lugs = [ellipsoid('lug%d' % i, (s_ * 0.046, 0.148, 0.0), (0.004, 0.006, 0.004), n=6) for i, s_ in enumerate((-1, 1))]
    bail = join([bail] + lugs, 'bail')
    hardi(bail, M_STEEL, lambda g, n: hexmix(0x7a828a, 0xb0b8c0, smooth(-0.3, 0.7, n[:, 1])), edge=0xd0d8e0)
    m = join([base, gl, cap, bail], "main")
    budget(m)
    ground([m])
    finish([m], 384, 160, key, angle=60)


def build_torch(key):
    reset(24)
    imats(globals())
    x0, x1 = -0.25, 0.2
    st = rod('staff', np.linspace(x0, x1, 50), lambda x: 0.0135 * (1 + 0.1 * smooth(0.1, -0.25, x)) * (0.85 + 0.15 * math.sqrt(max(0, min(1, (x - x0) / 0.006)))), 14, sq=2.0)
    dense(st, 0.01)
    displace(st, lambda g, n: 0.0008 * nz(g * [0.15, 1, 1], 200, 5) + 0.0005 * nz(g, 600, 6))
    shade(st)
    def scol(g, n):
        c = hexmix(0x8a6a44, 0xa88458, smooth(-0.5, 0.5, nz(g * [0.1, 2, 2], 300, 7)))
        return mixc(c, 0x1a1410, smooth(0.0, 0.16, g[:, 0]) * (0.7 + 0.3 * nz(g, 200, 8)))
    paint(st, scol, edge=0xb89468)
    give(st, M_HWOOD)
    # the rag head: a lumpy wound bundle, bands of wire round it
    def hr(x):
        u = (x - 0.08) / 0.13
        return 0.0135 + 0.017 * math.sin(max(0.0, min(1.0, u)) * math.pi) ** 0.6
    hd = rod('rags', np.linspace(0.075, 0.215, 40), hr, 28)
    dense(hd, 0.004)
    def wind(g, n):
        a = np.arctan2(g[:, 2], g[:, 1])
        s = np.sin((g[:, 0] * 260 + a * 1.0) * 1.0)
        return 0.0016 * smooth(0.2, 0.9, s) + 0.0012 * nz(g, 150, 9, 2) - 0.0015 * (np.abs(((g[:, 0] - 0.1) % 0.045) - 0.0225) < 0.0018)
    displace(hd, wind)
    shade(hd)
    def hcol(g, n):
        c = hexmix(0x3a2c20, 0x5a4430, smooth(-0.5, 0.5, nz(g, 250, 10)))
        c = mixc(c, 0x101010, smooth(0.1, 0.2, g[:, 0]) * (0.6 + 0.4 * nz(g, 300, 11)))
        wire = np.abs(((g[:, 0] - 0.1) % 0.045) - 0.0225) < 0.0016
        c = np.where(wire[:, None], hexmix(0x6a6a6a, 0x9a9a9a, 0.4 + 0.3 * nz(g, 900, 12)), c)
        return mixc(c, 0xc86a20, smooth(0.55, 0.8, nz(g, 200, 13)) * smooth(0.17, 0.21, g[:, 0]) * 0.8)
    paint(hd, hcol, edge=0x7a5a40)
    give(hd, material(key + '_rag', grain=(500, 0.1), ao=(0.004, 0.55), surf='cloth'))
    m = join([st, hd], 'main')
    budget(m)
    ground([m])
    finish([m], 384, 160, key, angle=60)


def build_glowstick(key, glow=0x7cf04a):
    reset(24)
    imats(globals())
    L, R = 0.15, 0.0072
    x0, x1 = -L / 2, L / 2
    tb = rod('tube', np.linspace(x0 + 0.004, x1 - 0.004, 40), lambda x: R * (1 - 0.06 * smooth(-0.015, 0.0, x) * smooth(0.015, 0.0, x)), 24)
    dense(tb, 0.005)
    shade(tb)
    paint(tb, lambda g, n: hexmix(glow, glow, 0) * (0.85 + 0.25 * np.clip(n[:, 1] * 0.5 + 0.5, 0, 1))[:, None] * (1 - 0.18 * (np.abs(g[:, 0]) < 0.002))[:, None], edge=0xe8ffd8)
    give(tb, material(key + '_glow', grain=(800, 0.03), ao=(0.003, 0.25), surf='glow'))
    caps = []
    for s_ in (-1, 1):
        cp = turned('cap%d' % (s_ + 1), [(0.0, -0.007), (0.0074, -0.0068), (0.0081, -0.005), (0.0081, 0.0), (0.0, 0.0)] if s_ < 0 else [(0.0, 0.0), (0.0081, 0.0), (0.0081, 0.005), (0.0074, 0.0068), (0.0, 0.007)], 24)
        xform(cp, T(x0 + 0.006 if s_ < 0 else x1 - 0.006, 0, 0))
        caps.append(cp)
    lp = loop_ring('loop', x1 + 0.011, 0.0, 0.0075, 0.006, 0.0018, 0.0016, n=24, m=8)
    cp = join(caps + [lp], 'caps')
    hardi(cp, M_PLASTIC, lambda g, n: hexmix(0x2a2c30, 0x3a3e44, smooth(-0.3, 0.7, n[:, 1])))
    m = join([tb, cp], 'main')
    budget(m)
    ground([m])
    finish([m], 256, 112, key, angle=60)
