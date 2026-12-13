"""
ITTAN-MOMEN (yk_tsukumo.ts, buildMomen): one tan of old bleached cotton, 4.48 m, lying flat along -z with its top
at +y. animateMomen bends every vertex onto a travelling-wave spine by its distance along the cloth, so the sheet
keeps a fine, even row spacing along its whole length. Two parts, both put into the one cloth mesh by the game:
  'cloth'  the open sheet: a plain weave, fold creases, tide marks, mildew, a brown handprint, old blood run back
           from the mouth and the eyes, yellowed and sooty toward a tail torn ragged; torn slits for the eyes and
           a torn mouth through it
  'clothx' what sits on it: rolled hems with a running stitch, the rolled lip of the head, wet eyeballs in the
           slits under swollen cloth lids, crowded human teeth round the mouth over a dark throat sac, threads
           pulled across the mouth, two long knotted cloth hands with a person's nails, a pasted paper charm, a
           darned patch, and the loose weft of the tail
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from ykit import *

reset(20); mats(globals())
M_COTTON = material('m_cotton', grain=(260, 0.1), ao=(0.012, 0.5), cav=0.04, surf='cloth', weave=(0.0042, 0.09))
L, W = 4.48, 0.36
hw = W / 2
rng = random.Random(11)

# --------------------------------------------------------------------------- the surface of the sheet
EYES = [(-0.075, 0.105), (0.075, 0.105)]          # (x, u) of each slit's centre
MOUTH = (0.0, 0.205)
CREASE = [k * 0.56 for k in range(1, 8)]

def sheet_h(x, u):
    """height of the cloth's top (game y) at (x, u): cupped a little across, creased where it was folded, crumpled
    at the head, pushed up over the eyeballs"""
    x = np.asarray(x, float); u = np.asarray(u, float)
    h = 0.006 + 0.006 * (x / hw) ** 2
    for c in CREASE:
        h = h + 0.0035 * np.exp(-((u - c) / 0.02) ** 2) - 0.0018 * np.exp(-((u - c - 0.035) / 0.025) ** 2)
    h = h + 0.0025 * np.sin(u * 70 + x * 25) * np.exp(-u / 0.35) * (0.5 + 0.5 * np.cos(x * 40))
    for ex, eu in EYES:
        d2 = ((x - ex) / 0.05) ** 2 + ((u - eu) / 0.035) ** 2
        h = h + 0.011 * np.exp(-d2 * 1.6)
    # the brow between the eyes and the head end puffed, as if something under it
    h = h + 0.006 * np.exp(-((u - 0.06) / 0.06) ** 2) * np.exp(-(x / 0.12) ** 2)
    return h

# the rows: dense at the head, where the eyes and mouth are cut, then even down the length
U_HEAD = 0.5
uh = np.linspace(0, U_HEAD, 73)
ub = np.linspace(U_HEAD, L, 143)[1:]
NH, NB = 40, 20
xs_h = np.linspace(-hw, hw, NH + 1)
xs_b = np.linspace(-hw, hw, NB + 1)

def rag(x):
    """how far the torn tail falls short of full length at x"""
    return 0.05 + 0.12 * np.abs(np.sin(x * 37 + 1.3)) * (0.5 + 0.5 * np.sin(x * 11)) + 0.03 * np.sin(x * 90)

verts = []; faces = []
def vid(p):
    verts.append(p); return len(verts) - 1
H = [[0] * (NH + 1) for _ in uh]
for i, u in enumerate(uh):
    for j, x in enumerate(xs_h):
        H[i][j] = vid((x, 0.0, -u))
B = [[0] * (NB + 1) for _ in ub]
for i, u in enumerate(ub):
    for j, x in enumerate(xs_b):
        t = smooth(L - 0.42, L, u)
        uu = u - t * rag(x)
        xx = x * (1 - 0.06 * t)
        B[i][j] = vid((xx, 0.0, -uu))

def keep(x, u):
    """False inside the torn slits and the mouth"""
    for ex, eu in EYES:
        a = (x - ex) / 0.042; b = (u - eu) / (0.011 * (1 - min(1, abs(a)) ** 2) + 0.002)
        if a * a + b * b < 1 + 0.25 * math.sin(x * 300 + u * 200): return False
    mx, mu = MOUTH
    a = (x - mx) / 0.078
    if abs(a) < 1:
        w = 0.014 * (1 - a * a) ** 0.6 + 0.003
        if abs(u - mu - 0.004 * math.sin(x * 60)) < w * (1 + 0.3 * math.sin(x * 210)): return False
    return True

for i in range(len(uh) - 1):
    for j in range(NH):
        cx = (xs_h[j] + xs_h[j + 1]) / 2; cu = (uh[i] + uh[i + 1]) / 2
        if keep(cx, cu): faces.append((H[i][j], H[i][j + 1], H[i + 1][j + 1], H[i + 1][j]))
# the step down from 40 columns to 20: each body quad on the seam takes the three head vertices along its top
last = H[-1]
for j in range(NB):
    faces.append((last[2 * j], last[2 * j + 1], last[2 * j + 2], B[0][j + 1], B[0][j]))
# a tear bitten out of the right edge two-thirds down
NOTCH = (2.62, 2.8)
for i in range(len(ub) - 1):
    for j in range(NB):
        cu = (ub[i] + ub[i + 1]) / 2
        if j >= NB - 2 and NOTCH[0] < cu < NOTCH[1] and (j == NB - 1 or abs(cu - 2.71) < 0.05): continue
        faces.append((B[i][j], B[i][j + 1], B[i + 1][j + 1], B[i + 1][j]))
sheet = obj('cloth', verts, faces)
# drop the vertices the cut left alone
bm = bmesh.new(); bm.from_mesh(sheet.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
bm.to_mesh(sheet.data); bm.free()
g = get_co(sheet)
g[:, 1] = sheet_h(g[:, 0], -g[:, 2]) + nz(g, 60, 3) * 0.0012
set_co(sheet, g)
recalc(sheet)

def blood_of(x, u):
    """old blood from the mouth and the eyes, run back along the cloth as it flew: 0..1"""
    b = np.zeros_like(x)
    mx, mu = MOUTH
    for k in range(9):
        sx = -0.065 + k * 0.016 + 0.004 * math.sin(k * 7)
        Lr = 0.06 + 0.22 * abs(math.sin(k * 3.7))
        t = np.clip((u - mu) / Lr, 0, 1)
        wdt = 0.003 + 0.006 * (1 - t)
        b = np.maximum(b, np.exp(-((x - sx - 0.01 * np.sin(u * 30 + k)) / wdt) ** 2) * (u > mu) * (1 - t) ** 1.4 * 0.8)
    b = np.maximum(b, np.exp(-(((x - mx) / 0.085) ** 2 + ((u - mu) / 0.02) ** 2) ** 2) * 0.75)
    for ex, eu in EYES:
        for k in range(2):
            sx = ex + (k - 0.5) * 0.03
            t = np.clip((u - eu) / (0.16 + 0.1 * k), 0, 1)
            b = np.maximum(b, np.exp(-((x - sx) / (0.004 + 0.004 * (1 - t))) ** 2) * (u > eu) * (1 - t) * 0.85)
        b = np.maximum(b, np.exp(-(((x - ex) / 0.05) ** 2 + ((u - eu) / 0.016) ** 2) ** 2) * 0.55)
    return b

def hand_print(x, u):
    """a brown handprint where something took hold of it once (a palm and four fingers and a thumb)"""
    cx, cu, a = -0.05, 1.32, 0.5
    px = (x - cx) * math.cos(a) - (u - cu) * math.sin(a); pu = (x - cx) * math.sin(a) + (u - cu) * math.cos(a)
    m = np.exp(-((px / 0.04) ** 2 + (pu / 0.045) ** 2) ** 2)
    for k, (fx, ln) in enumerate([(-0.027, 0.07), (-0.009, 0.08), (0.009, 0.077), (0.027, 0.062)]):
        m = np.maximum(m, np.exp(-(((px - fx) / 0.0075) ** 2 + ((pu + 0.045 + ln / 2) / (ln / 2)) ** 4)))
    m = np.maximum(m, np.exp(-(((px + 0.05 + (pu + 0.01) * 0.6) / 0.009) ** 2 + ((pu + 0.01) / 0.03) ** 4)))
    return m * smooth(-0.4, 0.3, nz(np.stack([x, u, u * 0], 1), 90, 41))

def cloth_col(g, n):
    x, u = g[:, 0], -g[:, 2]
    c = hexmix(0xf4f0e6, 0xfffcf4, smooth(-0.5, 0.5, nz(g, 30, 5)))
    yel = np.clip((u / L) ** 1.8 * 0.85 + smooth(0.3, 0.8, nz(g, 6, 6)) * 0.25, 0, 1)
    c = c + (C(0xd2bf90) - c) * yel[:, None]
    # dirt down in the old folds
    fold = sum(np.exp(-((u - cc - 0.03) / 0.02) ** 2) for cc in CREASE)
    c = c + (C(0xa89878) - c) * (np.clip(fold, 0, 1) * 0.45)[:, None]
    # tide marks: dried rings from wet spells
    for (tx, tu, r) in [(0.06, 0.82, 0.07), (-0.08, 1.9, 0.09), (0.02, 2.35, 0.06), (0.09, 3.1, 0.1), (-0.04, 3.75, 0.08)]:
        d = np.hypot((x - tx), (u - tu) * 0.8) * (1 + 0.15 * nz(g, 25, int(tu * 10)))
        ring = np.exp(-((d - r) / 0.005) ** 2) * 0.5 + smooth(r, r * 0.4, d) * 0.12
        c = c + (C(0x9a7e50) - c) * ring[:, None]
    # mildew: grey-green specks in clusters along the edges
    f1, f2 = cells(g, 140, 8)
    md = smooth(0.25, 0.0, f1) * smooth(0.25, 0.65, nz(g, 9, 9)) * smooth(0.05, 0.16, np.abs(x))
    c = c + (C(0x5e6650) - c) * (md * 0.75)[:, None]
    # soot and grime toward the tail, and the torn end grey
    c = c + (C(0x6e6a5e) - c) * (smooth(3.2, L, u) * 0.4 + smooth(L - 0.2, L, u) * 0.2)[:, None]
    # an indigo dyer's line along each selvedge
    sel = np.exp(-((np.abs(x) - (hw - 0.022)) / 0.0025) ** 2) * smooth(L - 0.3, L - 0.6, u)
    c = c + (C(0x3a4a6a) - c) * (sel * 0.55)[:, None]
    c = c + (C(0x6a4a2c) - c) * (hand_print(x, u) * 0.42)[:, None]
    b = blood_of(x, u)
    bc = hexmix(0x7a5444, 0x3a1410, smooth(0.2, 0.9, b))
    c = c + (bc - c) * (smooth(0.08, 0.5, b) * 0.9)[:, None]
    # stained dark round the torn holes
    return c

shade(sheet); paint(sheet, cloth_col); give(sheet, M_COTTON)

# --------------------------------------------------------------------------- what is on it
X = []
def on(x, u, lift=0.0):
    return (x, float(sheet_h(x, u)) + lift, -u)
U_HEM = L - 0.38
def ring_prof(a, b, k=6):
    return lambda t: [(math.cos(q) * a, math.sin(q) * b) for q in np.linspace(0, 2 * math.pi, k, endpoint=False)]
# the rolled hems down both edges, ending where the tail tears
for sx in (-1, 1):
    path = [on(sx * (hw - 0.003), u, 0.0015) for u in np.linspace(0.01, U_HEM, 130)]
    hm = sweep(f'hem{sx}', None, ring_prof(0.0062, 0.0042, 5), path=path, up=(0, 1, 0))
    displace(hm, lambda g, n: nz(g, 120, 12) * 0.0008)
    X.append(hard(hm, M_COTTON, lambda g, n: hexmix(0xe6dfcc, 0xf6f0e2, smooth(-0.5, 0.5, nz(g, 40, 13))) + (C(0xb8a478) - C(0xe6dfcc)) * (smooth(0.2, 1.0, -g[:, 2] / L) * 0.6)[:, None]))
    # the running stitch, one long dash in three, a little lifted where it crosses the weave
    st = []
    for k in range(int((U_HEM - 0.1) / 0.06)):
        u0 = 0.08 + k * 0.06 + rng.uniform(-0.004, 0.004); u1 = u0 + 0.026
        xx = sx * (hw - 0.0145)
        st.append(sweep(f'st{sx}_{k}', None, ring_prof(0.0011, 0.0008, 3), path=[on(xx, u0, 0.0006), on(xx + sx * 0.0004, (u0 + u1) / 2, 0.0013), on(xx, u1, 0.0006)]))
    X.append(hard(join(st, f'stitch{sx}'), M_CLOTH, lambda g, n: hexmix(0x7a6a50, 0x9a8a6a, smooth(-0.5, 0.5, nz(g, 200, 14)))))
# the head's rolled lip: the end of the bolt rolled back on itself, creased and grubby
lip_pts = [(x, float(sheet_h(x, 0.0)) + 0.006 + 0.002 * math.sin(x * 40), 0.004) for x in np.linspace(-hw - 0.002, hw + 0.002, 40)]
lip = sweep('lip', None, lambda t: [(math.cos(q) * 0.0125 * (1 + 0.12 * math.sin(t * 60)), math.sin(q) * 0.0105) for q in np.linspace(0, 2 * math.pi, 9, endpoint=False)], path=lip_pts, up=(0, 0, 1))
displace(lip, lambda g, n: nz(g, 150, 15) * 0.0012)
X.append(hard(lip, M_COTTON, lambda g, n: hexmix(0xd8d0bc, 0xf2ecde, smooth(-0.4, 0.6, n[:, 1] + nz(g, 60, 16) * 0.3))))
# the slit eyes: wet eyeballs pushing up through tears in the cloth, the torn cloth swollen round them like lids
for k, (ex, eu) in enumerate(EYES):
    top = float(sheet_h(ex, eu))
    X.append(eyeball(f'eye{k}', (ex, top - 0.009, -eu), 0.0175, (ex * 0.6, 1.0, 0.25), iris=0xa8b0a4, iris2=0x5a6a62, pupil='round', side=(1, 0, 0), white=0xe8dcb0, veins=0.9, res=4, ir=0.42))
    # the lids: a swollen rolled edge round the tear, thicker at its corners
    ring = []
    for a in np.linspace(0, 2 * math.pi, 41):
        sa = math.sin(a)
        rx = 0.044 * math.cos(a); ru = (0.0125 + 0.002 * math.sin(a * 5)) * sa
        ring.append(on(ex + rx, eu + ru, 0.0015 + 0.002 * abs(sa)))
    ld = sweep(f'lid{k}', None, lambda t: [(math.cos(q) * 0.004 * (1 + 0.6 * abs(math.cos(t * 2 * math.pi))), math.sin(q) * 0.0034) for q in np.linspace(0, 2 * math.pi, 7, endpoint=False)], path=ring, up=(0, 1, 0), caps=True)
    X.append(hard(ld, M_COTTON, lambda g, n: hexmix(0x4a1e18, 0x8a5a48, smooth(-0.6, 0.6, nz(g, 260, 17 + k))) ))
    # torn threads stuck across the corners of the slit
    for t in range(3):
        xa = ex + (t - 1) * 0.022 + rng.uniform(-0.004, 0.004)
        p0 = on(xa, eu - 0.013, 0.002); p1 = on(xa + rng.uniform(-0.01, 0.01), eu + 0.013, 0.002)
        mid = ((p0[0] + p1[0]) / 2, max(p0[1], p1[1]) + 0.004 + 0.004 * (t % 2), (p0[2] + p1[2]) / 2)
        X.append(hard(sweep(f'eth{k}{t}', [p0, mid, p1], ring_prof(0.0007, 0.0007, 4), n=8), M_CLOTH, lambda g, n: C(0x8a6a4a, len(g))))
# the mouth: a ragged tear across the cloth, crowded human teeth along both lips, a dark wet sac of throat under it
mx, mu = MOUTH
throat = ellipsoid('throat', (mx, float(sheet_h(mx, mu)) - 0.024, -mu), (0.072, 0.03, 0.03), None, 8)
displace(throat, lambda g, n: nz(g, 140, 18) * 0.003)
X.append(hard(throat, M_FLESH, lambda g, n: hexmix(0x1c0607, 0x4a1418, smooth(-0.6, 0.6, nz(g, 160, 19)) * 0.6 + smooth(-0.004, -0.03, g[:, 1]) * 0.4)))
for side, s in (('u', -1), ('l', 1)):
    # the torn lip: cloth rolled and soaked brown, a gum ridge in it
    pts = []
    for x in np.linspace(-0.08, 0.08, 31):
        a = x / 0.078
        w = 0.014 * max(0.0, 1 - a * a) ** 0.6 + 0.003
        pts.append(on(mx + x, mu + s * (w + 0.002) + 0.004 * math.sin(x * 60), 0.0015))
    lp = sweep(f'mlip{side}', None, lambda t: [(math.cos(q) * 0.0045, math.sin(q) * 0.004) for q in np.linspace(0, 2 * math.pi, 7, endpoint=False)], path=pts, up=(0, 1, 0))
    displace(lp, lambda g, n: nz(g, 300, 20) * 0.0012)
    X.append(hard(lp, M_FLESH, lambda g, n: hexmix(0x5a1a14, 0x9a4a3a, smooth(-0.5, 0.5, nz(g, 200, 21)))))
    def curve(t, s=s):
        x = -0.066 + t * 0.132; a = x / 0.078
        w = 0.014 * max(0.0, 1 - a * a) ** 0.6 + 0.003
        p = on(mx + x, mu + s * (w - 0.001) + 0.004 * math.sin(x * 60), -0.001)
        return p
    X.append(teeth_row(f'teeth{side}', curve, 13 if s < 0 else 12, (0, -0.55, s * 0.85), 0.012 if s < 0 else 0.0105, 0.0042, 31 + (s > 0), gaps=(4,) if s < 0 else (7, 8)))
# threads pulled taut across the mouth, as if it was once sewn shut and tore open
for t in range(4):
    x = mx - 0.045 + t * 0.03 + rng.uniform(-0.004, 0.004)
    a = x / 0.078; w = 0.014 * max(0.0, 1 - a * a) ** 0.6 + 0.006
    p0 = on(x, mu - w, 0.002); p1 = on(x + rng.uniform(-0.006, 0.006), mu + w, 0.002)
    if t == 2:   # this one snapped: two loose ends
        X.append(hard(sweep(f'mth{t}a', [p0, (p0[0], p0[1] - 0.006, p0[2] - 0.006), (p0[0] + 0.002, p0[1] - 0.012, p0[2] - 0.004)], ring_prof(0.0008, 0.0008, 4), n=8), M_CLOTH, lambda g, n: C(0x5a2a1a, len(g))))
        continue
    mid = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 - 0.003, (p0[2] + p1[2]) / 2)
    X.append(hard(sweep(f'mth{t}', [p0, mid, p1], ring_prof(0.0008, 0.0008, 4), n=8), M_CLOTH, lambda g, n: C(0x6a3020, len(g))))
# the hands: tabs of cloth out of each edge, gathered at the wrist, long knotted fingers with a person's nails
HU = 0.42
for sx in (-1, 1):
    base_x = sx * hw
    # the wrist: cloth gathered and twisted
    wr = ellipsoid(f'wrist{sx}', (base_x + sx * 0.022, float(sheet_h(base_x, HU)) + 0.002, -HU), (0.03, 0.009, 0.028), None, 8)
    displace(wr, lambda g, n: np.sin(np.arctan2(g[:, 2] + HU, g[:, 0] - base_x) * 9) * 0.0016 + nz(g, 200, 22) * 0.001)
    palm = ellipsoid(f'palm{sx}', (base_x + sx * 0.055, float(sheet_h(base_x, HU)) + 0.001, -HU), (0.03, 0.007, 0.026), None, 8)
    fing = []
    for f, (dz, ln, sp) in enumerate([(-0.022, 0.085, -0.5), (-0.008, 0.1, -0.15), (0.008, 0.096, 0.15), (0.022, 0.078, 0.5)]):
        a = sp * 0.6
        pts = []; rad = []
        for k in range(7):
            t = k / 6
            d = 0.075 + t * ln
            curl = math.sin(t * math.pi * 0.8) * 0.012 - t * t * 0.03
            pts.append((base_x + sx * (d * math.cos(a * (0.3 + t))), float(sheet_h(base_x, HU)) + curl, -HU + dz + d * math.sin(a * (0.3 + t)) * 0.8))
            rad.append(0.0062 - 0.0022 * t + (0.0014 if k in (2, 4) else 0.0))
        fing.append(skin_tube(f'fing{sx}{f}', pts, rad, sub=2))
        # the nail: a person's, cracked and dirty, on the end of a cloth finger
        tip = np.array(pts[-1]); prev = np.array(pts[-2]); d = tip - prev; d /= np.linalg.norm(d)
        nl = ellipsoid(f'nail{sx}{f}', tuple(tip - d * 0.004 + np.array([0, 0.0026, 0])), (0.0052, 0.0012, 0.0042), None, 4)
        X.append(hard(nl, M_BONE, lambda g, n: hexmix(0x9a8a62, 0xd8c8a0, smooth(-0.5, 0.5, nz(g, 600, 23)))))
    hand = fuse([wr, palm] + fing, f'hand{sx}', 0.0026, 1400)
    tipx = base_x + sx * 0.16
    def hand_col(g, n):
        c = hexmix(0xe0d8c4, 0xf6f2e6, smooth(-0.5, 0.5, nz(g, 90, 24)))
        far = smooth(hw + 0.1, hw + 0.17, np.abs(g[:, 0]))
        c = c + (C(0x4a1a12) - c) * (far * 0.85)[:, None]                       # fingertips black with old blood
        return c + (C(0x9a8a6a) - c) * (smooth(0.0, -0.6, n[:, 1]) * 0.3)[:, None]
    X.append(hard(hand, M_COTTON, hand_col))
# a paper charm pasted on, half torn away, its ink run
oc, ou, oa = 0.03, 0.92, 0.22
def plate(name, sx_, sz_, nx, nz_, t):
    pl = grid_mesh(name, [[(-sx_ / 2 + sx_ * j / nx, 0.0, -sz_ / 2 + sz_ * i / nz_) for j in range(nx + 1)] for i in range(nz_ + 1)])
    if get_nor(pl)[:, 1].mean() < 0: flip(pl)
    solidify(pl, t, 0.0)
    return pl
ofu = plate('ofuda', 0.05, 0.15, 8, 24, 0.0012)
g = get_co(ofu)
# torn: the far end ragged
g[:, 2] = np.where(g[:, 2] < -0.05, g[:, 2] + 0.02 * np.abs(np.sin(g[:, 0] * 160)) * smooth(-0.05, -0.075, g[:, 2]), g[:, 2])
xr = g[:, 0] * math.cos(oa) + g[:, 2] * math.sin(oa); zr = -g[:, 0] * math.sin(oa) + g[:, 2] * math.cos(oa)
xr = xr + oc; ur = -zr + ou
g = np.stack([xr, sheet_h(xr, ur) + 0.0012 + g[:, 1], -ur], 1)
set_co(ofu, g)
def ofu_col(g, n):
    # back into the charm's own frame for the brush strokes
    x, u = g[:, 0] - oc, -g[:, 2] - ou
    px = x * math.cos(oa) - u * math.sin(oa); pu = x * math.sin(oa) + u * math.cos(oa)
    c = hexmix(0xd8c89a, 0xeee2b8, smooth(-0.5, 0.5, nz(g, 200, 25)))
    ink = (np.abs(px) < 0.004 + 0.002 * np.sin(pu * 90)) * (np.abs(pu) < 0.055)
    for (a, b, w) in [(-0.03, -0.012, 0.016), (0.0, 0.004, 0.012), (0.03, 0.02, 0.014), (-0.05, -0.04, 0.01)]:
        ink = ink | ((np.abs(pu - a) < 0.003) & (np.abs(px - b * 0.3) < w))
    c = c + (C(0x18120c) - c) * (ink * 0.85)[:, None]
    c = c + (C(0x8a6a3a) - c) * (smooth(0.2, 0.6, nz(g, 70, 26)) * 0.35)[:, None]
    return c
X.append(hard(ofu, M_PAPER, ofu_col))
# a darned patch of faded indigo cotton, sewn on with big crooked stitches
pc_u = 2.18
pt = plate('patch', 0.09, 0.11, 10, 12, 0.0016)
g = get_co(pt)
xr = g[:, 0] + 0.07 + 0.004 * np.sin(g[:, 2] * 80); ur = -g[:, 2] + pc_u
g = np.stack([xr, sheet_h(xr, ur) + 0.0016 + g[:, 1], -ur], 1)
set_co(pt, g)
X.append(hard(pt, M_COTTON, lambda g, n: hexmix(0x5a6a86, 0x8a96aa, smooth(-0.5, 0.5, nz(g, 60, 27))) + (C(0xb8b0a0) - C(0x6a7690)) * (smooth(0.1, 0.6, nz(g, 30, 28)) * 0.4)[:, None]))
xs_ = []
for k in range(14):
    t = k / 14; perim = t * 4
    side_, f = int(perim), perim - int(perim)
    corners = [(0.025, pc_u - 0.055), (0.115, pc_u - 0.055), (0.115, pc_u + 0.055), (0.025, pc_u + 0.055), (0.025, pc_u - 0.055)]
    a0, a1 = corners[side_], corners[side_ + 1]
    cx_ = a0[0] + (a1[0] - a0[0]) * f; cu_ = a0[1] + (a1[1] - a0[1]) * f
    for d in (-1, 1):
        p0 = on(cx_ - 0.006, cu_ - 0.006 * d, 0.002); p1 = on(cx_ + 0.006, cu_ + 0.006 * d, 0.002)
        xs_.append(sweep(f'xs{k}{d}', [p0, ((p0[0] + p1[0]) / 2, max(p0[1], p1[1]) + 0.0012, (p0[2] + p1[2]) / 2), p1], ring_prof(0.001, 0.0008, 4), n=6))
X.append(hard(join(xs_, 'darn'), M_CLOTH, lambda g, n: hexmix(0x3a2a1c, 0x5a4430, smooth(-0.5, 0.5, nz(g, 300, 29)))))
# the tail: loose weft threads hanging out of the torn end, a few knotted, a few long; and the notch frayed
th = []
for k in range(44):
    x = -hw * 0.94 + (k / 43) * hw * 1.88 + rng.uniform(-0.003, 0.003)
    u0 = L - float(rag(np.array(x))) * 0.94 - 0.01
    Ln = rng.uniform(0.04, 0.12) + (0.18 if rng.random() < 0.18 else 0.0)
    ww = rng.uniform(-0.03, 0.03)
    pts = [on(x, u0, 0.0005), (x + ww * 0.3, float(sheet_h(x, u0)) - 0.002, -(u0 + Ln * 0.35)), (x + ww, float(sheet_h(x, u0)) - 0.008 * rng.random(), -(u0 + Ln * 0.7)), (x + ww * 1.4, float(sheet_h(x, u0)) - 0.012 * rng.random(), -(u0 + Ln))]
    th.append(sweep(f'th{k}', pts, ring_prof(0.0013, 0.0011, 3), n=6))
    if rng.random() < 0.2:
        q = pts[2]; th.append(ellipsoid(f'kn{k}', q, (0.0028, 0.0024, 0.0028), None, 3))
for k in range(10):
    u0 = NOTCH[0] + 0.01 + k * 0.017
    x = hw - 0.03 - rng.uniform(0, 0.012)
    pts = [on(x, u0, 0.0005), (x + 0.012, float(sheet_h(x, u0)) - 0.002, -(u0 + 0.008)), (x + 0.02 + rng.uniform(0, 0.02), float(sheet_h(x, u0)) - 0.005, -(u0 + 0.016))]
    th.append(sweep(f'nt{k}', pts, ring_prof(0.0012, 0.001, 4), n=6))
X.append(hard(join(th, 'threads'), M_COTTON, lambda g, n: hexmix(0x9a907a, 0xc8bea4, smooth(-0.5, 0.5, nz(g, 300, 30)))))

clothx = join(X, 'clothx')
finish([sheet, clothx], 1024, 512, 'yk_momen')
