"""
CHOCHIN-OBAKE (yk_tsukumo.ts, buildChochin): a bellows paper lantern that has split along one hoop into a mouth.
Parts in the 'float' frame (the lantern's foot at y 0, 0.62 tall): 'paper' (drawn unlit, so it glows: the bake is
its light, bright where the candle is near and brown at the folds), 'caps' (hoops, the broken hoop's ends in the
corners of the mouth, lacquered rims, iron bail, the candle stub, paper curling back round the torn eye socket) and
'tongue'. The eye and its lid stay in code.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from ykit import *

reset(20); mats(globals())
CH_H, CH_NR, CH_MW = 0.62, 12, 1.25
CH_YM = 5 * CH_H / CH_NR
EA, EYY, ER = math.pi / 2 + 0.38, 0.45, 0.058
def chRb(y): return 0.11 + np.maximum(0, np.sin(np.pi * y / CH_H)) ** 0.7 * 0.15
def chRad(y):
    b = np.abs(np.sin(np.pi * y * CH_NR / CH_H))
    return chRb(y) * (0.955 + 0.045 * np.sqrt(b))
def chOpen(a):
    d = a - math.pi / 2
    return np.where(np.abs(d) < CH_MW, np.cos(d / CH_MW * math.pi / 2), 0.0)
def chP(a, y0, up):
    o = chOpen(a); fall = np.exp(-np.abs(y0 - CH_YM) / 0.09)
    y = y0 + (0.075 if up else -0.055) * o * fall
    r = chRad(y0) * (1 + (0.04 if up else 0.09) * o * fall)
    return np.stack([np.cos(a) * r, y, np.sin(a) * r], -1)

# ------------------------------------------------------------------ the paper: jaw below the split, lip above
NA = 64
def sheet(name, y0, y1, up, ny):
    rows = []
    for j in range(ny + 1):
        y = y0 + (y1 - y0) * j / ny
        a = np.linspace(0, 2 * math.pi, NA, endpoint=False)
        rows.append([tuple(p) for p in chP(a, np.full(NA, y), up)])
    return grid_mesh(name, rows, close_u=True)
lo = sheet('jawp', 0.004, CH_YM, False, 20)
hi = sheet('lipp', CH_YM, CH_H - 0.004, True, 28)
paper = join([lo, hi], 'paperj')
# ragged edges along the split and a hole torn round the eye
def kill(c):
    a = np.mod(np.arctan2(c[:, 2], c[:, 0]), 2 * math.pi)
    rag = nz(c, 90, 3) * 0.012
    split = (chOpen(a) > 0.02) & (np.abs(c[:, 1] - CH_YM) < 0.004 + 0.018 * chOpen(a) * (0.6 + 0.8 * (0.5 + 0.5 * nz(c, 40, 4))))
    da = np.arctan2(np.sin(a - EA), np.cos(a - EA)) * chRb(c[:, 1])
    eye = np.hypot(da, c[:, 1] - EYY) < ER * 1.08 + rag
    return split | eye
bm = bmesh.new(); bm.from_mesh(paper.data)
cs = np.array([[f.calc_center_median().x, f.calc_center_median().z, -f.calc_center_median().y] for f in bm.faces])
kk = kill(cs)
bmesh.ops.delete(bm, geom=[f for f, k in zip(bm.faces, kk) if k], context='FACES')
bm.to_mesh(paper.data); bm.free(); paper.data.update()
solidify(paper, 0.0016)
def paper_col(g, n):
    y = g[:, 1]
    rr = np.c_[g[:, 0], np.zeros(len(g)), g[:, 2]]; rr /= (np.linalg.norm(rr, axis=1)[:, None] + 1e-9)
    out = smooth(-0.2, 0.2, np.sum(n * rr, axis=1))
    # the glow: brightest at the candle's height, falling off to the rims; darker in each fold
    glow = 1 - (np.abs(y - CH_H * 0.42) / (CH_H * 0.6)) ** 2 * 0.8
    fold = np.abs(np.sin(np.pi * y * CH_NR / CH_H))
    base = hexmix(0xd8925a, 0xfff4d8, np.clip(glow * (0.6 + 0.4 * np.sqrt(fold)), 0, 1))
    fib = smooth(-0.4, 0.6, nz(g * [1, 3, 1], 260, 5)) * 0.12
    base = base * (1 - fib)[:, None]
    stain = smooth(0.4, 0.7, nz(g, 18, 6, 2)) * 0.4
    base = base + (C(0x6a3a1c) - base) * stain[:, None]
    soot = smooth(CH_H * 0.8, CH_H, y) * 0.7
    base = base + (C(0x2a1a10) - base) * soot[:, None]
    # one great character brushed on the back in ink, faded and split by the folds
    a = np.mod(np.arctan2(g[:, 2], g[:, 0]), 2 * math.pi)
    u = (a - 3 * math.pi / 2) * 0.24; v = (y - CH_H * 0.5) / 0.2
    stroke = (np.exp(-((u - 0.0) / 0.018) ** 2) * (np.abs(v) < 0.9) + np.exp(-((v - 0.45) / 0.06) ** 2) * (np.abs(u) < 0.07)
              + np.exp(-((v + 0.1) / 0.06) ** 2) * (np.abs(u) < 0.09) + np.exp(-((u + v * 0.1 - 0.05) / 0.016) ** 2) * (v < -0.2) * (v > -0.9))
    ink = np.clip(stroke, 0, 1) * smooth(0.0, 0.4, 0.5 + 0.5 * nz(g, 60, 7)) * 0.85
    base = base + (C(0x1a0e0a) - base) * ink[:, None]
    inner = hexmix(0xffc070, 0xfff0c8, np.clip(glow, 0, 1))
    return inner + (base - inner) * out[:, None]
hard(paper, M_PAPER, paper_col, edge=0x8a4a24)
pp = [paper]
# shreds hanging from the lip and standing up off the jaw
sh = []
rng = random.Random(9)
for i in range(18):
    a = math.pi / 2 - CH_MW * 0.85 + i / 18 * CH_MW * 1.7
    o = float(chOpen(np.array(a)))
    for up in (True, False):
        L = 0.012 + rng.uniform(0, 0.035) * o
        p0 = chP(np.array(a - 0.035), np.array(CH_YM), up); p1 = chP(np.array(a + 0.035), np.array(CH_YM), up)
        pm = chP(np.array(a), np.array(CH_YM), up) * [0.97, 1, 0.97] + [0, -L if up else L * 0.7, 0]
        s_ = obj(f'shred{i}{up}', [tuple(p0), tuple(p1), tuple(pm)], [(0, 1, 2)])
        solidify(s_, 0.0012); sh.append(s_)
pp.append(hard(join(sh, 'shreds'), M_PAPER, lambda g, n: hexmix(0xd8b890, 0xffe0b0, smooth(-0.5, 0.5, nz(g, 200, 8))), edge=0x8a5a30))
# a person's teeth along both lips, crowded and yellow, wet gum behind
def lipc(t, up, w):
    a = math.pi / 2 - CH_MW * w + t * CH_MW * 2 * w
    p = chP(np.array(a), np.array(CH_YM), up)
    return (p[0] * 0.955, p[1] + (-0.006 if up else 0.006), p[2] * 0.955)
pp.append(gum('ug', [lipc(t, True, 0.72) for t in np.linspace(0, 1, 20)], (0.006, 0.005)))
pp.append(gum('lg', [lipc(t, False, 0.64) for t in np.linspace(0, 1, 20)], (0.006, 0.005)))
pp.append(teeth_row('ut', lambda t: lipc(t, True, 0.7), 16, (0, -1, 0.15), 0.032, 0.0115, 31, gaps=(3, 11), rot_fn=lambda t: -(t - 0.5) * 2.2))
pp.append(teeth_row('lt', lambda t: lipc(t, False, 0.62), 14, (0, 1, 0.15), 0.026, 0.011, 32, gaps=(5,), rot_fn=lambda t: -(t - 0.5) * 2.0))
# the flame inside
fl = join([ellipsoid('flame', (0, 0.185, 0), (0.016, 0.04, 0.016), None, 4), ellipsoid('core', (0, 0.17, 0), (0.008, 0.02, 0.008), None, 3)], 'flame')
pp.append(hard(fl, M_PAPER, lambda g, n: hexmix(0xffa040, 0xffffe0, smooth(0.2, 0.15, g[:, 1]))))
paper = join(pp, 'paper')

# ------------------------------------------------------------------ the caps: hoops, rims, bail, candle
cc = []
for i in range(1, CH_NR):
    y0 = i * CH_H / CH_NR
    if abs(y0 - CH_YM) < 1e-3:
        a = np.linspace(math.pi / 2 + CH_MW, math.pi / 2 + 2 * math.pi - CH_MW, 40)
        pts = chP(a, np.full(40, y0), False) * [1.012, 1, 1.012]
        cc.append(sweep('brk', None, lambda t: [(math.cos(b) * 0.0034, math.sin(b) * 0.0026) for b in np.linspace(0, 2 * math.pi, 6, endpoint=False)], path=[tuple(p) for p in pts]))
        for sg in (-1, 1):
            a = math.pi / 2 + sg * CH_MW; p = chP(np.array(a), np.array(y0), False)
            cc.append(sweep(f'bend{sg}', [(p[0] * 1.01, p[1], p[2] * 1.01), (p[0] * 1.06 - sg * 0.02, p[1] + 0.012, p[2] * 1.1), (p[0] * 1.04 - sg * 0.05, p[1] + 0.03 * (1 if sg > 0 else -0.4), p[2] * 1.18)],
                            lambda t: [(math.cos(b) * 0.003 * (1 - 0.5 * t), math.sin(b) * 0.0024 * (1 - 0.5 * t)) for b in np.linspace(0, 2 * math.pi, 6, endpoint=False)], n=10))
        continue
    up = y0 > CH_YM
    a = np.linspace(0, 2 * math.pi, 49)
    pts = chP(a, np.full(49, y0), up) * [1.008, 1, 1.008]
    cc.append(sweep(f'hoop{i}', None, lambda t: [(math.cos(b) * 0.0028, math.sin(b) * 0.0022) for b in np.linspace(0, 2 * math.pi, 6, endpoint=False)], path=[tuple(p) for p in pts], caps=False))
hoops = hard(join(cc, 'hoops'), M_BAMBOO, lambda g, n: hexmix(0x2a160a, 0x5a3418, smooth(-0.5, 0.5, nz(g, 300, 11))))
rims = join([lathe('rimb', [(0, -0.05), (0.09, -0.052), (0.118, -0.046), (0.126, -0.02), (0.12, 0.012), (0.104, 0.016)], 32),
             lathe('rimt', [(0.104, CH_H - 0.016), (0.12, CH_H - 0.012), (0.126, CH_H + 0.02), (0.118, CH_H + 0.046), (0.07, CH_H + 0.054), (0, CH_H + 0.056)], 32)], 'rims')
def rim_col(g, n):
    c = hexmix(0x0c0808, 0x2a1814, smooth(-0.5, 0.5, nz(g, 200, 12)))
    line = np.maximum(np.exp(-((g[:, 1] + 0.028) / 0.007) ** 2), np.exp(-((g[:, 1] - CH_H - 0.028) / 0.007) ** 2))
    c = c + (C(0xb03a1e) - c) * line[:, None]
    return c + (C(0x4a3a2e) - c) * (smooth(0.65, 0.8, nz(g, 120, 13)) * 0.35)[:, None]          # lacquer worn through
hard(rims, M_LACQ, rim_col, edge=0x8a6a4a)
bail = sweep('bail', [(-0.1, CH_H + 0.05, 0), (-0.08, CH_H + 0.16, 0), (0, CH_H + 0.22, 0), (0.08, CH_H + 0.16, 0), (0.1, CH_H + 0.05, 0)], lambda t: [(math.cos(b) * 0.0045, math.sin(b) * 0.0045) for b in np.linspace(0, 2 * math.pi, 8, endpoint=False)], n=24)
bail = join([bail] + [ellipsoid(f'riv{sx}', (sx, CH_H + 0.05, 0), (0.009, 0.009, 0.009), None, 3) for sx in (-0.1, 0.1)], 'bail')
hard(bail, M_IRON, lambda g, n: hexmix(0x1a1612, 0x3a3430, smooth(-0.5, 0.5, nz(g, 300, 14))) + (C(0x5a2c14) - C(0x1a1612)) * (smooth(0.3, 0.6, nz(g, 200, 15)) * 0.6)[:, None])
cord = rope('cord', [(0, CH_H + 0.22, 0), (0.01, CH_H + 0.32, 0.005), (-0.005, CH_H + 0.45, 0)], 0.003, 2, 1200, n=20, col=(0x6a5030, 0x9a8058))
candle = lathe('candle', [(0, 0.0), (0.02, 0.0), (0.022, 0.03), (0.017, 0.035), (0.016, 0.13), (0.012, 0.142), (0, 0.142)], 14)
drips = [sweep(f'drip{k}', [(math.cos(k * 1.7) * 0.016, 0.13, math.sin(k * 1.7) * 0.016), (math.cos(k * 1.7) * 0.0185, 0.1 - k * 0.012, math.sin(k * 1.7) * 0.0185)], lambda t: [(math.cos(b) * 0.004 * (1 + 0.4 * t), math.sin(b) * 0.003 * (1 + 0.4 * t)) for b in np.linspace(0, 2 * math.pi, 6, endpoint=False)], n=6) for k in range(4)]
cand = hard(join([candle] + drips, 'candle'), M_BONE, lambda g, n: hexmix(0xe8dcc0, 0xfff4e0, smooth(-0.5, 0.5, nz(g, 300, 16))))
wick = hard(cyl('wick', (0, 0.149, 0), 0.0016, 0.014, 6), M_IRON, lambda g, n: C(0x140c08, len(g)))
# torn paper curling back round the eye
cur = []
for i in range(12):
    a = i / 12 * 2 * math.pi; r0 = ER * 1.06
    ea = EA + math.cos(a) * r0 / float(chRb(EYY)); ey = EYY + math.sin(a) * r0
    p = chP(np.array(ea), np.array(ey), True); nn = np.array([math.cos(ea), 0, math.sin(ea)]); L = 0.016 + rng.uniform(0, 0.018)
    q0 = chP(np.array(ea - 0.08), np.array(ey), True); q1 = chP(np.array(ea + 0.08), np.array(ey), True)
    tip = p + nn * L + np.array([0, -math.sin(a) * L * 0.4, 0])
    s_ = obj(f'curl{i}', [tuple(q0), tuple(q1), tuple(tip)], [(0, 1, 2)]); solidify(s_, 0.0012); cur.append(s_)
curl = hard(join(cur, 'curls'), M_PAPER, lambda g, n: hexmix(0x8a2a18, 0xc03a24, smooth(-0.5, 0.5, nz(g, 200, 17))), edge=0x3a100a)
caps = join([hoops, rims, bail, cord, cand, wick, curl], 'caps')

# ------------------------------------------------------------------ the tongue
def tc(t): return (math.sin(t * 4) * 0.03, -t * 0.55 + max(0, t - 0.8) * 0.2, 0.03 + math.sin(t * 2.4) * 0.09)
tg = sweep('tongue', [tc(t) for t in np.linspace(0, 1, 12)], lambda t: [(math.cos(b) * 0.054 * (1 - 0.5 * t), math.sin(b) * 0.014 * (1 - 0.4 * t)) for b in np.linspace(0, 2 * math.pi, 12, endpoint=False)], n=28, up=(0, 0, 1))
subsurf(tg, 1)
displace(tg, lambda g, n: nz(g, 300, 21) * 0.0012 - np.exp(-(g[:, 0] / 0.006) ** 2) * 0.002)
tg = hard(tg, M_FLESH, lambda g, n: hexmix(0x9a2a3a, 0xe06070, smooth(-0.5, 0.5, nz(g, 200, 22)) * 0.7 + 0.3 * smooth(0.0, 0.8, n[:, 2])))
tg.name = 'tongue'
finish([paper, caps, tg], 1024, 512, 'yk_chochin')
