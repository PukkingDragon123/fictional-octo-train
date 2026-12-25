"""
THE TALLOW PIGEON (src/creatures/species/tallow_pigeon.ts): its whole body as one mesh, 'skin', in the kit rig's body
frame at the rest pose (floor y = 0, head to +z), which src/creatures/kit/blSkin.ts skins to the rig's bones; the four
drip beads ('drip0..3') ride their own bones rigidly so they can crawl down the column.

A city pigeon that came back as a candle. From the shoulders down it has run into a lumpy column of old tallow, grey
feathers still clouded through it and a few quills sticking out where they set; the wings have slumped into two long
drips down its sides, barred and feathered only at the shoulder; the tail is a drip with three feathers stuck in it.
At the floor it has spread into a puddle of itself, grimy at the rim, pink scaled toes poking up through it. The neck
is still a pigeon's, puffed and shot green and violet; the head is too small for it, orange-eyed, the wax creeping up
over its left cheek and half burying that eye; the crown is a charred wick crusted black.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)

M_WAX = material('tp_wax', grain=(260, 0.08), ao=(0.012, 0.6), fleck=(320, 0.74, 0.5, 0xfffcf0), cav=0.1, surf='wet', gloss=0.4)
M_FEATH = material('tp_feather', grain=(500, 0.12), ao=(0.008, 0.6), cav=0.08, surf='organic')
M_EYE = material('tp_eye', grain=(900, 0.03), ao=(0.002, 0.3), surf='glass', gloss=0.8)
M_HORN = material('tp_horn', grain=(600, 0.08), ao=(0.003, 0.5), cav=0.08, surf='matte')
M_SOOT = material('tp_wick', grain=(500, 0.2), ao=(0.003, 0.4), surf='matte')

NECK = np.array([0, 0.25, 0.025]); HEAD = np.array([0, 0.315, 0.045])
WING = {1: (np.array([0.06, 0.21, -0.005]), np.array([0.08, 0.09, -0.035])), -1: (np.array([-0.06, 0.21, -0.005]), np.array([-0.08, 0.09, -0.035]))}
TAIL = np.array([0, 0.15, -0.08])
FEET = {1: np.array([0.03, 0.012, 0.05]), -1: np.array([-0.03, 0.012, 0.05])}

def wing_path(k):
    w0, w1 = WING[k]
    return [w0 + [k * 0.004, 0.03, 0.02], w0 + [k * 0.022, 0.0, 0.0], (w0 + w1) / 2 + [k * 0.038, 0, 0], w1 + [k * 0.03, 0, 0], w1 + [k * 0.026, -0.045, -0.006], w1 + [k * 0.022, -0.075, -0.004]]

def column_r(y):
    return np.interp(y, [0.0, 0.02, 0.05, 0.1, 0.15, 0.2, 0.24, 0.27], [0.12, 0.1, 0.088, 0.086, 0.084, 0.078, 0.06, 0.035])

# ------------------------------------------------------------------ the body: column, puddle, wings, tail, neck, head
def build_body():
    P = []
    # the column: a lathe with a lean forward up top, then lumped
    prof = [(0.0, 0.004), (0.105, 0.004), (0.1, 0.02)] + [(float(column_r(y)), y) for y in np.linspace(0.04, 0.27, 12)] + [(0.0, 0.28)]
    col = lathe('column', prof, 32)
    warp(col, lambda g: g + np.stack([0 * g[:, 0], 0 * g[:, 0], smooth(0.15, 0.27, g[:, 1]) * 0.014], 1))
    P.append(col)
    # the puddle: a lopsided spill, thicker at the back where it ran from, with a tongue run out to the left front
    pud = blob('puddle', lambda x, y, z: (x * (0.15 + 0.03 * (x > 0)), np.maximum(y, -0.2) * 0.012 + 0.006, z * 0.14 - 0.01), 16)
    P.append(pud)
    P.append(ellipsoid('tongue', (-0.1, 0.004, 0.08), (0.06, 0.006, 0.04), RY(0.6), 10))
    # runnels standing off the column, swelling to beads where they meet the puddle
    for i in range(11):
        a = i / 11 * math.pi * 2 + 0.3 * math.sin(i * 2.3)
        y0 = 0.24 - 0.05 * abs(math.sin(i * 1.7))
        pts = []
        for y in np.linspace(y0, 0.02, 6):
            r = float(column_r(y)) - 0.001
            pts.append((math.cos(a) * r, y, math.sin(a) * r + (0.014 * smooth(0.15, 0.27, y))))
        rr = 0.0045 + 0.003 * abs(math.sin(i * 3.1))
        bead = 0.3 + 0.5 * abs(math.sin(i * 5.3))
        P.append(skin_tube(f'run{i}', pts, [rr * 0.6, rr * 0.8, rr * (1.0 + 0.6 * (bead < 0.5)), rr * (1.0 + 0.6 * (bead >= 0.5)), rr * 1.1, rr * 1.6], 1))
    # the wings: feathered shoulders slumping into long drips down the sides
    for k, (w0, w1) in WING.items():
        pts = wing_path(k)
        P.append(skin_tube(f'wing{k}', [tuple(p) for p in pts], [(0.026, 0.02), (0.036, 0.024), (0.032, 0.02), (0.024, 0.016), (0.012, 0.011), (0.006, 0.006)], 1))
    # the tail drip at the back
    P.append(skin_tube('tail', [tuple(TAIL + [0, 0.04, 0.03]), tuple(TAIL), tuple(TAIL + [0, -0.05, -0.03]), tuple(TAIL + [0, -0.1, -0.04]), tuple(TAIL + [0, -0.13, -0.036])],
                       [(0.035, 0.02), (0.03, 0.018), (0.022, 0.015), (0.012, 0.01), (0.007, 0.007)], 1))
    # shoulders, the puffed neck, the small head
    P.append(ellipsoid('shoulder', (0, 0.235, 0.0), (0.075, 0.04, 0.07), None, 10))
    P.append(skin_tube('neck', [tuple(NECK + [0, -0.045, -0.012]), tuple(NECK), tuple(NECK + [0, 0.04, 0.012])], [0.052, 0.049, 0.031], 2))
    P.append(ellipsoid('head', tuple(HEAD + [0, 0.004, -0.004]), (0.03, 0.03, 0.036), None, 10))
    P.append(ellipsoid('cheekwax', tuple(HEAD + [0.022, -0.004, 0.002]), (0.016, 0.026, 0.024), None, 8))      # wax up the left cheek
    body = fuse(P, 'body', 0.0028, None, 2)
    def disp(g, n):
        y = g[:, 1]
        dh = np.linalg.norm(g - HEAD, axis=1); dn = np.linalg.norm((g - NECK) / [1, 1.4, 1], axis=1)
        a = np.arctan2(g[:, 2], g[:, 0])
        waxy = smooth(0.29, 0.22, y) * smooth(0.035, 0.05, dh)
        d = (np.sin(a * 9 + nz(g * [1, 0.2, 1], 30, 1) * 2) * 0.0016 + nz(g, 40, 2, 2) * 0.003) * waxy * smooth(0.0, 0.03, y)
        # sagging folds where it has slumped, horizontal, low on the column
        d += np.sin(y * 260 + nz(g, 20, 3) * 3) * 0.0012 * smooth(0.12, 0.04, y) * smooth(0.01, 0.03, y)
        # the puddle's surface: ripples set hard
        d += np.sin(np.hypot(g[:, 0], g[:, 2]) * 300) * 0.0005 * smooth(0.02, 0.0, y)
        # feathers: overlapping scales on the neck, head and the wing shoulders
        f1, f2 = cells(g * [1, 1.6, 1], 140, 4)
        fe = smooth(0.06, 0.04, dn) + smooth(0.04, 0.03, dh) * smooth(0.02, 0.0, g[:, 0] - 0.012)
        for k, (w0, w1) in WING.items():
            fe += smooth(0.06, 0.03, np.linalg.norm(g - w0, axis=1)) * smooth(0.13, 0.17, y)
        fe = np.clip(fe, 0, 1)
        d += (smooth(0.0, 0.35, f1) * 0.0014 - smooth(0.05, 0.0, f2 - f1) * 0.0008) * fe
        return d
    displace(body, disp)
    decimate(body, 14000)
    shade(body)
    return body

def body_col(g, n, v):
    y = g[:, 1]
    dh = np.linalg.norm(g - HEAD, axis=1); dn = np.linalg.norm((g - NECK) / [1, 1.4, 1], axis=1)
    WAX = [(0xe4d4b0, 0xf4ead4), (0xdcc8a0, 0xeee0c0), (0xd4ccc4, 0xece6de)][v]
    c = hexmix(WAX[0], WAX[1], smooth(-0.6, 0.6, nz(g, 60, 10, 2)))
    # the grey of the old feathers clouded through the upper column
    cl = smooth(0.55, 0.9, nz(g * [1, 0.5, 1], 22, 11, 2) * 0.7 + smooth(0.14, 0.26, y) * 0.7)
    c = c + (hexmix(0x9a9ca4, 0xb4b4b8, smooth(-0.5, 0.5, nz(g, 120, 12))) - c) * (cl * 0.45)[:, None]
    # warm where it is thick, as if lit through
    c = c + (C(0xf0c890) - c) * (smooth(0.3, 0.8, nz(g, 18, 26)) * smooth(0.02, 0.08, y) * 0.3)[:, None]
    # glossy runnels catch a highlight on their crests; dust and fluff stuck in the low wax; the puddle rim grimy
    cv = cavity_vals
    c = c + (C(0xfffaf0) - c) * (np.clip(-cv * 700, 0, 0.35))[:, None]
    c = c * (1 - np.clip(cv * 500, 0, 0.2))[:, None]
    grime = smooth(0.05, 0.0, y) * smooth(0.06, 0.14, np.hypot(g[:, 0], g[:, 2] + 0.01)) + smooth(0.85, 0.95, nz(g, 260, 13) * 0.5 + 0.5) * smooth(0.12, 0.0, y)
    c = c + (hexmix(0x5a4a38, 0x7a6a50, smooth(-0.5, 0.5, nz(g, 90, 14))) - c) * (np.clip(grime, 0, 1) * 0.7)[:, None]
    # wings: grey feathers at the shoulder with the two black bars, wax below
    for k, (w0, w1) in WING.items():
        wp = wing_path(k)
        a0, a1 = wp[1], wp[3]
        t = np.clip(((g - a0) @ (a1 - a0)) / np.dot(a1 - a0, a1 - a0), -1, 2)
        near = smooth(0.06, 0.04, np.linalg.norm((g - (a0 + (a1 - a0) * np.clip(t, 0, 1)[:, None])) * [1, 0.5, 1], axis=1)) * smooth(0.05, 0.07, g[:, 0] * k)
        fe = near * smooth(0.95, 0.6, t + nz(g, 40, 15 + k) * 0.12)
        wc = hexmix(0x7a808e, 0x9aa0ac, smooth(-0.5, 0.5, nz(g, 200, 16)))
        bars = (np.abs(t - 0.35) < 0.05) | (np.abs(t - 0.55) < 0.05)
        wc = np.where(bars[:, None], C(0x1e1e24, len(g)), wc)
        c = c + (wc - c) * fe[:, None]
    # the neck: grey under a green and violet sheen; the head grey, the wax over its left cheek
    nk = smooth(0.06, 0.035, dn) * smooth(0.035, 0.05, dh)
    sheen = 0.5 + 0.5 * np.sin(g[:, 0] * 120 + g[:, 1] * 80 + nz(g, 40, 17) * 3)
    ncol = hexmix(0x3a8a5a, 0x7a3a98, sheen) * 0.75 + hexmix(0x5a6070, 0x7a8090, smooth(-0.5, 0.5, nz(g, 200, 18))) * 0.25
    c = c + (ncol - c) * nk[:, None]
    hd = smooth(0.045, 0.034, dh) * smooth(0.012, -0.002, g[:, 0] - nz(g, 90, 19) * 0.006)
    c = c + (hexmix(0x7a8090, 0x9aa0ae, smooth(-0.5, 0.5, nz(g, 260, 20))) - c) * hd[:, None]
    # the white cere at the beak root, a smudge of soot round the wick
    c = c * (1 - 0.6 * smooth(0.03, 0.0, np.linalg.norm(g - (HEAD + [0, 0.03, -0.006]), axis=1)))[:, None]
    return c

def build_bits(body):
    """eyes, beak, wick, toes, the quills set in the wax and the tail feathers stuck in the drip"""
    bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
    out = []
    # the eyes: the right one bright orange in a red ring; the left one half under the wax
    for k in (1, -1):
        c = HEAD + [k * 0.026, 0.012, 0.012]
        e = ellipsoid(f'eye{k}', tuple(c), (0.0075, 0.0075, 0.0075), None, 8)
        shade(e)
        def ecol(g, n, c=c, k=k):
            d = g - c; dz = d @ np.array([k * 0.8, 0.0, 0.6]) / 0.0075
            iris = hexmix(0xe86a10, 0xffa030, smooth(0.6, 0.95, dz))
            iris = np.where((dz > 0.86)[:, None], C(0x080402, len(g)), iris)
            ring = smooth(0.2, 0.4, dz) * smooth(0.55, 0.45, dz)
            iris = iris + (C(0xc02a1a) - iris) * ring[:, None]
            gl = smooth(0.003, 0.001, np.linalg.norm(g - (c + [k * 0.004, 0.003, 0.004]), axis=1))
            return iris + (C(0xffffff) - iris) * gl[:, None]
        paint(e, ecol)
        give(e, M_EYE)
        out.append(e)
    # the beak with its powdery white cere
    bk = skin_tube('beak', [tuple(HEAD + [0, 0.0, 0.03]), tuple(HEAD + [0, -0.003, 0.046]), tuple(HEAD + [0, -0.008, 0.06]), tuple(HEAD + [0, -0.012, 0.064])], [(0.0095, 0.008), (0.0065, 0.006), (0.0035, 0.004), (0.0012, 0.0012)], 2)
    ce = ellipsoid('cere', tuple(HEAD + [0, 0.006, 0.036]), (0.008, 0.005, 0.009), None, 6)
    b = join([bk, ce], 'beakc'); shade(b)
    paint(b, lambda g, n: np.where((g[:, 1] > HEAD[1] + 0.003)[:, None] & (g[:, 2] < HEAD[2] + 0.045)[:, None], hexmix(0xe8e4dc, 0xfaf8f0, smooth(-0.5, 0.5, nz(g, 600, 21))), hexmix(0x2a2428, 0x4a4248, smooth(0.0, 1.0, n[:, 1]))))
    give(b, M_HORN)
    out.append(b)
    # the wick: a charred twist up out of the crown, crusted with a bead of black
    w = skin_tube('wick', [tuple(HEAD + [0, 0.02, -0.008]), tuple(HEAD + [0.002, 0.045, -0.012]), tuple(HEAD + [-0.003, 0.064, -0.006]), tuple(HEAD + [0.004, 0.072, 0.004])], [0.0042, 0.0032, 0.0024, 0.0016], 2)
    displace(w, lambda g, n: np.sin(np.arctan2(g[:, 2] - HEAD[2], g[:, 0]) * 3 + g[:, 1] * 400) * 0.0007)
    cr = ellipsoid('crust', tuple(HEAD + [0.003, 0.068, 0.0]), (0.0045, 0.004, 0.0045), None, 6)
    displace(cr, lambda g, n: nz(g, 900, 22) * 0.001)
    ww = join([w, cr], 'wick'); decimate(ww, 900); shade(ww)
    paint(ww, lambda g, n: hexmix(0x0a0806, 0x3a2e24, smooth(HEAD[1] + 0.06, HEAD[1] + 0.03, g[:, 1]) * smooth(-0.3, 0.6, nz(g, 500, 23))))
    give(ww, M_SOOT)
    out.append(ww)
    # toes: three forward, one back, pink and scaled, poking up out of the puddle
    TT = []
    for k, f in FEET.items():
        for a in (-0.5, 0.0, 0.5, math.pi):
            L = 0.032 if a != math.pi else 0.016
            d = np.array([math.sin(a), 0, math.cos(a)])
            p0 = f + [0, -0.004, 0]
            pts = [p0, p0 + d * L * 0.5 + [0, 0.004, 0], p0 + d * L + [0, -0.002, 0]]
            TT.append(skin_tube(f'toe{k}{a}', [tuple(p) for p in pts], [0.0048, 0.0038, 0.0016], 1))
            cl = skin_tube(f'claw{k}{a}', [tuple(p0 + d * L * 0.9 + [0, -0.001, 0]), tuple(p0 + d * (L + 0.008) + [0, -0.005, 0])], [0.0018, 0.0004], 0)
            TT.append(cl)
    toes = join(TT, "toes"); shade(toes)
    def tcol(g, n):
        c = hexmix(0xb05a5a, 0xd88078, smooth(-0.5, 0.5, nz(g, 500, 24)))
        sc = np.abs(np.sin(g[:, 2] * 900)) > 0.85
        c = c * (1 - 0.25 * sc)[:, None]
        return c
    paint(toes, tcol)
    give(toes, M_HORN)
    out.append(toes)
    # quills set in the wax, and the tail feathers stuck in the drip
    Q = []
    rnd = np.random.RandomState(5)
    for i in range(9):
        a = rnd.uniform(0, math.pi * 2); y = rnd.uniform(0.07, 0.2)
        r = float(column_r(y))
        hit = bvh.ray_cast(V(math.cos(a) * 0.2, y, math.sin(a) * 0.2), V(-math.cos(a), 0, -math.sin(a)))
        if hit[0] is None: continue
        p = np.array([math.cos(a) * 0.2, y, math.sin(a) * 0.2]) + np.array([-math.cos(a), 0, -math.sin(a)]) * hit[3]
        d = np.array([math.cos(a), -0.6, math.sin(a)]); d /= np.linalg.norm(d)
        L = rnd.uniform(0.02, 0.035)
        Q.append(skin_tube(f'q{i}', [tuple(p - d * 0.004), tuple(p + d * L)], [0.0016, 0.0006], 0, n=4))
        # the ragged vane on the end
        c0 = p + d * L * 0.7
        vane = ellipsoid(f'v{i}', (0, 0, 0), (0.0045, L * 0.35, 0.0012), None, 3)
        xform(vane, M(T(*c0), look(d)))
        Q.append(vane)
    for j, ang in enumerate((-0.35, 0.0, 0.3)):
        base = TAIL + [0, -0.06, -0.034]
        d = np.array([math.sin(ang) * 0.5, -0.25, -1.0]); d /= np.linalg.norm(d)
        f = ellipsoid(f'tf{j}', (0, 0, 0), (0.012, 0.04, 0.0022), None, 4)
        xform(f, M(T(*(base + d * 0.04)), look(d)))
        Q.append(f)
        Q.append(skin_tube(f'ts{j}', [tuple(base), tuple(base + d * 0.075)], [0.0012, 0.0006], 0, n=5))
    qq = join(Q, 'quills'); recalc(qq); shade(qq)
    def qcol(g, n):
        c = hexmix(0x5a5e6a, 0x8a909c, smooth(-0.5, 0.5, nz(g, 300, 25)))
        tip = smooth(0.13, 0.1, g[:, 1]) * (g[:, 2] < -0.1)
        return c + (C(0x1e1e24) - c) * (tip * 0.6)[:, None]
    paint(qq, qcol)
    give(qq, M_FEATH)
    out.append(qq)
    return out

def build_drip(i):
    """a bead of wax crawling down the column, in the body frame at its bone's rest place, flattened onto the wax"""
    a = i * 1.7 + 0.4
    d = np.array([math.cos(a) * 0.07, 0.12 + 0.06 - i * 0.01, math.sin(a) * 0.07])
    o = d + np.array([d[0] * 0.12, 0, d[2] * 0.12])
    b = skin_tube(f'drip{i}', [tuple(o + [0, 0.016, 0]), tuple(o + [0, 0.004, 0]), tuple(o + [0, -0.006, 0]), tuple(o + [0, -0.012, 0])], [(0.003, 0.0015), (0.006, 0.004), (0.0095, 0.0075), (0.003, 0.003)], 1)
    shade(b)
    paint(b, lambda g, n: hexmix(0xd8c8a4, 0xf8f0dc, smooth(0.0, 0.8, n[:, 1] + 0.3)))
    give(b, M_WAX)
    b.name = f'drip{i}'; b.data.name = f'drip{i}'
    return b

body = build_body()
cavity_vals = cavity(body, 2)
# feathers or wax per face, by what the paint says is there
paint(body, lambda g, n: body_col(g, n, 0))
def region(gc, gn):
    dh = np.linalg.norm(gc - HEAD, axis=1); dn = np.linalg.norm((gc - NECK) / [1, 1.4, 1], axis=1)
    fe = (dn < 0.05) | ((dh < 0.04) & (gc[:, 0] < 0.012))
    return np.where(fe, 1, 0)
assign(body, [M_WAX, M_FEATH], region)
bits = build_bits(body)
print('[tp] parts', tris(body), [(b.name, tris(b)) for b in bits])
skin = join([body] + bits, 'skin')
skin.data.name = 'skin'
drips = [build_drip(i) for i in range(4)]
print('[tallow_pigeon] tris', tris(skin))
finish_pixel([skin] + drips, 'tallow_pigeon', tpm=64, poly=3000, spikes=0.7)
