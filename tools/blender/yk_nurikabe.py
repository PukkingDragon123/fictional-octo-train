"""
NURIKABE (src/content/furniture/zm_kisaragi.ts jp_nurikabe_wall): one metre of an old earthen wall, tiling along x
(every surface is periodic in x, so the segments join). Parts, in the furniture frame (the tile's centre, y up):
  'cap'            the footing (field stones bedded in mud, moss in the joints), the beam and the tiled roof:
                   concave flat tiles in courses, round tiles over the joints, crested discs at the eaves, the ridge
  'wall1','wall3'  the lime-skinned clay body of the plain variants (state.v), battered, with its rain streaks,
                   flaked holes showing the clay and straw, cracks, rising damp and moss; one image per variant,
                   the back the mirror of the front (the breathing swell is one patch turned to both faces)
  'wallh0','wallh2' the same with a big piece of the skin come away on both faces, the clay gone to the lath
  'lath0','lath2'  the split bamboo lath in those holes, lashed with straw, clay still clinging, straw ends
  'face'           v 1: two swollen plaster lids almost shut on the front, a wet eye in each slit
  'swell'          the patch of the upper face kisaragiFx.ts pushes out as the wall breathes (same texels)
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from ykit import *

reset(20); mats(globals())
Y0, Y1 = 0.27, 2.3
ZB, ZT = 0.26, 0.215
def zf(y):
    return ZB + (ZT - ZB) * (np.asarray(y, float) - Y0) / (Y1 - Y0)
SW = (-0.36, 0.36, 1.36, 2.24)          # the swell's rect (kisaragiFx.ts BX +- BW, BY +- BH)
HOLES = {0: (-0.3, 0.2, 0.6, 1.24, 3), 2: (-0.24, 0.24, 0.56, 1.18, 7)}
TAU = 2 * math.pi

# --------------------------------------------------------------------------- the face images (numpy)
IW, IH = 512, 1024
def pnoise(cx, cy, seed, octaves=4, W=IW, H=IH):
    """value noise 0..1, periodic across x (cx cells across the metre), cy cells up the face"""
    rs = np.random.RandomState(seed)
    out = np.zeros((H, W)); amp = 1.0; tot = 0.0
    for o in range(octaves):
        gx, gy = cx * 2 ** o, cy * 2 ** o
        grid = rs.rand(gy + 1, gx)
        xs = np.arange(W) / W * gx; ys = np.arange(H) / H * gy
        x0 = np.floor(xs).astype(int); fx = xs - x0; x1 = (x0 + 1) % gx; x0 = x0 % gx
        y0 = np.floor(ys).astype(int); fy = ys - y0; y1 = np.minimum(y0 + 1, gy)
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
        v = (grid[y0][:, x0] * (1 - fx) + grid[y0][:, x1] * fx) * (1 - fy)[:, None] + (grid[y1][:, x0] * (1 - fx) + grid[y1][:, x1] * fx) * fy[:, None]
        out += v * amp; tot += amp; amp *= 0.5
    return out / tot
XX = (np.arange(IW) + 0.5) / IW - 0.5
YY = Y0 + (np.arange(IH) + 0.5) / IH * (Y1 - Y0)
GX, GY = np.meshgrid(XX, YY)
def px_of(x, y):
    return int((x + 0.5) * IW) % IW, int((y - Y0) / (Y1 - Y0) * IH)
def stamp(mask, x, y, r, v=1.0):
    i, j = px_of(x, y)
    rr = int(math.ceil(r))
    for di in range(-rr, rr + 1):
        for dj in range(-rr, rr + 1):
            if di * di + dj * dj <= r * r:
                jj, ii = j + dj, (i + di) % IW
                if 0 <= jj < IH: mask[jj, ii] = max(mask[jj, ii], v)
def crack(mask, x, y, n, seed, w0=3.6):
    r = random.Random(seed)
    a = -math.pi / 2 + r.uniform(-0.3, 0.3)
    for k in range(n):
        L = r.uniform(0.04, 0.09)
        a += r.uniform(-0.5, 0.5); a = max(-math.pi + 0.4, min(-0.4, a))
        nx, ny = x + math.cos(a) * L, y + math.sin(a) * L
        w = max(1.2, w0 * (1 - k / n))
        for t in np.linspace(0, 1, int(L * IH / 2.0) + 2):
            stamp(mask, x + (nx - x) * t, y + (ny - y) * t, w)
        if r.random() < 0.25 and k < n - 2:
            crack(mask, nx, ny, max(2, (n - k) // 2), seed * 7 + k, w * 0.6)
        x, y = nx, ny
        if y < Y0 + 0.05: break
def face_image(v):
    rgb = np.zeros((IH, IW, 3))
    lime = np.array(srgb(0xf0ebdf)); lime2 = np.array(srgb(0xfaf7ee))
    m = pnoise(6, 12, 100 + v)
    rgb[:] = lime + (lime2 - lime) * m[..., None]
    rgb *= (0.97 + 0.06 * np.random.RandomState(200 + v).rand(IH, IW))[..., None]          # the grain of the lime
    # the two coats: the lower greyer, a faint seam where they meet
    ym = (Y0 + Y1) / 2
    rgb = rgb * np.where(GY < ym, 0.96, 1.0)[..., None]
    rgb = rgb * (1 - 0.08 * np.exp(-((GY - ym) / 0.004) ** 2))[..., None]
    # rain run down from the cap: streaks hanging from the eave drips, a dark band right under the beam
    st = np.zeros((IH, IW))
    rr = random.Random(300 + v)
    for k in range(14):
        xs = (k + rr.uniform(0, 1)) / 14 - 0.5
        w = rr.uniform(0.006, 0.02); L = rr.uniform(0.4, 1.6)
        dx = np.abs(((GX - xs + 0.5) % 1.0) - 0.5)
        st = np.maximum(st, np.exp(-(dx / w) ** 2) * smooth(Y1 - L, Y1 - 0.05, GY) * rr.uniform(0.4, 1.0))
    st = st * (0.6 + 0.4 * pnoise(24, 3, 310 + v, 2))
    st = np.maximum(st, smooth(Y1 - 0.18, Y1, GY) * 0.8)
    rgb = rgb + (np.array(srgb(0x7a7262)) - rgb) * (st * 0.6)[..., None]
    # rising damp: the foot of the wall darker and yellowed to a tide line, moss above the footing
    tide = Y0 + 0.28 + 0.12 * pnoise(8, 1, 320 + v, 3)[0][None, :]
    damp = smooth(tide, tide - 0.12, GY)
    rgb = rgb + (np.array(srgb(0xb4a688)) - rgb) * (damp * 0.55)[..., None]
    rgb = rgb * (1 - 0.18 * np.exp(-((GY - tide) / 0.006) ** 2))[..., None]
    moss_n = pnoise(40, 80, 330 + v, 3)
    moss = smooth(Y0 + 0.22 + 0.15 * moss_n, Y0, GY) * smooth(0.4, 0.65, moss_n + 0.25 * pnoise(10, 20, 331 + v))
    mc = np.array(srgb(0x4e5e30)) + (np.array(srgb(0x8a9a4a)) - np.array(srgb(0x4e5e30))) * pnoise(80, 160, 332 + v, 2)[..., None]
    rgb = rgb + (mc - rgb) * (np.clip(moss, 0, 1) * 0.9)[..., None]
    # mould: black specks in clusters
    sp = (np.random.RandomState(340 + v).rand(IH, IW) > 0.985) * smooth(0.55, 0.75, pnoise(5, 10, 341 + v))
    rgb = rgb * (1 - sp * 0.6)[..., None]
    # flaked holes: the lime gone, the clay and its chopped straw under it, a pale broken edge and its shadow
    fl = pnoise(9, 18, 350 + v, 4)
    lower = smooth(1.5, 0.4, GY) * 0.12 + smooth(Y1 - 0.4, Y1, GY) * 0.08
    hole = (fl + lower) > 0.63
    if v in HOLES:
        hx0, hx1, hy0, hy1, _ = HOLES[v]
        hole |= (GX > hx0 - 0.05) & (GX < hx1 + 0.05) & (GY > hy0 - 0.05) & (GY < hy1 + 0.05) & ((fl + 0.3) > 0.62)
    if True:
        sx0, sx1, sy0, sy1 = SW
        hole &= ~((GX > sx0 - 0.05) & (GX < sx1 + 0.05) & (GY > sy0 - 0.05) & (GY < sy1 + 0.05))
    clay = np.array(srgb(0xa48a66)) + (np.array(srgb(0x7a6244)) - np.array(srgb(0xa48a66))) * pnoise(60, 120, 360 + v, 2)[..., None]
    straw = np.zeros((IH, IW)); rs = random.Random(370 + v)
    for k in range(2600):
        x, y = rs.uniform(-0.5, 0.5), rs.uniform(Y0, Y1)
        i, j = px_of(x, y)
        if not hole[min(IH - 1, j), i]: continue
        a = rs.uniform(0, math.pi); L = rs.uniform(4, 11)
        for t in range(int(L)):
            ii, jj = int(i + math.cos(a) * t) % IW, int(j + math.sin(a) * t)
            if 0 <= jj < IH: straw[jj, ii] = 1
    clay = clay + (np.array(srgb(0xd8bc78)) - clay) * (straw * 0.8)[..., None]
    hf = hole.astype(float)
    up = np.roll(hf, -2, 0); dn = np.roll(hf, 2, 0)
    rgb = np.where(hole[..., None], clay, rgb)
    rgb = rgb * (1 - 0.45 * (hf * (1 - up)))[..., None]                         # the shadow under the lime's edge
    rgb = rgb + (np.array(srgb(0xfffcf2)) - rgb) * (((1 - hf) * dn) * 0.6)[..., None]   # the broken edge catching light
    # cracks from under the cap and from the holes
    cm = np.zeros((IH, IW))
    rc = random.Random(380 + v)
    for k in range(3):
        x = rc.uniform(-0.45, 0.45)
        if SW[0] - 0.05 < x < SW[1] + 0.05: x = rc.choice([-0.44, 0.42])
        crack(cm, x, Y1 - 0.03, 12, 390 + v * 10 + k)
    for k in range(4):
        crack(cm, rc.uniform(-0.48, 0.48), rc.uniform(0.6, 1.2), 6, 400 + v * 10 + k, 2.4)
    if v == 1:
        for ex in (-0.27, 0.27):        # hairlines radiating from the lids
            for k in range(6):
                a = k / 6 * TAU + rc.uniform(-0.3, 0.3)
                x, y = ex + math.cos(a) * 0.11, 1.22 + math.sin(a) * 0.07
                for t in np.linspace(0, 1, 40):
                    stamp(cm, x + math.cos(a) * 0.12 * t + 0.01 * math.sin(t * 20 + k), y + math.sin(a) * 0.08 * t, 1.2 * (1 - t) + 0.6)
        stain = np.exp(-(((np.abs(GX) - 0.27) / 0.2) ** 2 + ((GY - 1.15) / 0.18) ** 2))
        rgb = rgb + (np.array(srgb(0xb8a070)) - rgb) * (stain * 0.35)[..., None]
    sx0, sx1, sy0, sy1 = SW
    cm *= ~((GX > sx0 - 0.02) & (GX < sx1 + 0.02) & (GY > sy0 - 0.02) & (GY < sy1 + 0.02))
    rgb = rgb + (np.array(srgb(0x2a2018)) - rgb) * (cm * 0.85)[..., None]
    rgb = rgb + (np.array(srgb(0xfffaf0)) - rgb) * ((np.roll(cm, -2, 0) * (1 - cm)) * 0.25)[..., None]
    return np.clip(rgb, 0, 1)
imgs = {v: face_image(v) for v in (0, 1, 2, 3)}
# the swell's patch is the same in every variant (one Blender patch serves them all), feathered into each
sx0, sx1, sy0, sy1 = SW
fe = smooth(0.06, 0.0, np.maximum(np.maximum(sx0 - GX, GX - sx1), np.maximum(sy0 - GY, GY - sy1)))
for v in (1, 2, 3):
    imgs[v] = imgs[v] + (imgs[0] - imgs[v]) * fe[..., None]
full = np.ones((IH, IW * 4, 4))
for v in range(4):
    full[:, v * IW:(v + 1) * IW, :3] = imgs[v]
decal = bpy.data.images.new('nk_faces', IW * 4, IH, alpha=True)
decal.colorspace_settings.name = 'sRGB'
decal.pixels.foreach_set(full.astype(np.float32).ravel())
decal.pack()
M_LIME = material('nk_lime', grain=(300, 0.05), ao=(0.02, 0.5), decal=decal, cav=0.04, surf='ceramic')

def wall_disp(g, v):
    """a gentle unevenness of the rammed clay under the lime, periodic in x, flat on the swell's patch"""
    x, y = g[:, 0], g[:, 1]
    d = (0.003 * np.sin(TAU * x * 2 + v) * np.sin(y * 7 + v) + 0.002 * np.sin(TAU * x * 5 + y * 13 + v * 2) + 0.0015 * np.cos(TAU * x * 3 - y * 9))
    sx0, sx1, sy0, sy1 = SW
    keep = smooth(0.0, 0.06, np.maximum(np.maximum(sx0 - x, x - sx1), np.maximum(sy0 - y, y - sy1)))
    return d * keep

def decal_uv(ob, v):
    uvl = ob.data.uv_layers.new(name='decal')
    me = ob.data
    co = get_co(ob)
    for poly in me.polygons:
        n = poly.normal; nz_ = -n.y      # game z
        ys = [co[me.loops[li].vertex_index][1] for li in poly.loop_indices]
        zs = [co[me.loops[li].vertex_index][2] for li in poly.loop_indices]
        on_face = abs(nz_) > 0.6 and all(abs(z) > float(zf(y)) - 0.012 for y, z in zip(ys, zs))
        for li in poly.loop_indices:
            p = co[me.loops[li].vertex_index]
            if on_face:
                s = 1.0 if nz_ > 0 else -1.0
                uvl.data[li].uv = ((v + (s * p[0] + 0.5)) / 4.0, (p[1] - Y0) / (Y1 - Y0))
            else:
                uvl.data[li].uv = (-1.0, -1.0)

def body(name, v, hole=None):
    rows = []
    NX = 21
    for y in np.linspace(Y0 - 0.01, Y1 + 0.01, 42):
        z = float(zf(y))
        ring = [(x, y, z) for x in np.linspace(-0.5, 0.5, NX)] + [(x, y, -z) for x in np.linspace(0.5, -0.5, NX)]
        rows.append(ring)
    ob = grid_mesh(name, rows, close_u=True, cap=True)
    recalc(ob)
    g = get_co(ob)
    side = np.abs(g[:, 2]) > 0.1
    d = wall_disp(np.stack([np.where(g[:, 2] > 0, g[:, 0], -g[:, 0]), g[:, 1], g[:, 2]], 1), v) * side
    g[:, 2] = g[:, 2] + np.sign(g[:, 2]) * d
    set_co(ob, g)
    if hole:
        hx0, hx1, hy0, hy1, seed = hole
        r = random.Random(seed)
        out = []
        N = 40
        for k in range(N):
            a = k / N * TAU
            ca, sa = math.cos(a), math.sin(a)
            cx, cy = (hx0 + hx1) / 2, (hy0 + hy1) / 2; hw, hh = (hx1 - hx0) / 2, (hy1 - hy0) / 2
            s_ = min(hw / max(abs(ca), 1e-6), hh / max(abs(sa), 1e-6)) * (0.92 + 0.12 * math.sin(a * 7 + seed) + r.uniform(-0.05, 0.05))
            out.append((cx + ca * s_, cy + sa * s_))
        for s in (1, -1):
            zs = [0.12, 0.3]
            rows = []
            for zz in zs:
                rows.append([(s * px, py, s * (float(zf(py)) - 0.034 + (zz - 0.12) * 0.6)) for (px, py) in out])
            cutter = grid_mesh(f'cut{name}{s}', rows, close_u=True, cap=True)
            recalc(cutter)
            boolean(ob, cutter)
    decal_uv(ob, v)
    def col(g, n):
        dep = zf(g[:, 1]) - np.abs(g[:, 2])
        c = hexmix(0xe4ddcc, 0xf0ebdf, smooth(-0.5, 0.5, nz(g, 30, 500 + v)))
        clay = hexmix(0x8a7050, 0xa88c66, smooth(-0.5, 0.5, nz(g, 200, 501)))
        clay = clay + (C(0xd0b070) - clay) * (smooth(0.55, 0.75, nz(g * [1, 1, 1], 500, 502)) * 0.6)[:, None]
        return c + (clay - c) * smooth(0.004, 0.01, dep)[:, None]
    shade(ob, 1.2); paint(ob, col); give(ob, M_LIME)
    return ob

OUT = []
for v in (1, 3):
    OUT.append(body(f'wall{v}', v))
for v in (0, 2):
    OUT.append(body(f'wallh{v}', v, HOLES[v]))

# the lath in each hole: split bamboo strips across and up, lashed with straw at the crossings, clay clinging
def lath(v):
    hx0, hx1, hy0, hy1, seed = HOLES[v]
    r = random.Random(seed + 50)
    P = []
    for s in (1, -1):
        def at(x, y, dz):
            return (s * x, y, s * (float(zf(y)) - 0.03 + dz))
        xs = np.arange(hx0 + 0.02, hx1 - 0.01, 0.042)
        ys = np.arange(hy0 + 0.03, hy1 - 0.01, 0.05)
        for i, x in enumerate(xs):
            pts = [at(x + 0.003 * math.sin(y * 20 + i), y, 0.004 * (1 if (int(y / 0.05) + i) % 2 else -1)) for y in np.linspace(hy0 - 0.02, hy1 + 0.02, 8)]
            P.append(sweep(f'lv{v}{s}{i}', pts, lambda t: [(math.cos(q) * 0.006, math.sin(q) * 0.0028) for q in np.linspace(0, TAU, 5, endpoint=False)], n=6, up=(0, 0, 1)))
        for j, y in enumerate(ys):
            pts = [at(x, y + 0.002 * math.sin(x * 30 + j), 0.008 + 0.003 * (1 if (int((x - hx0) / 0.042) + j) % 2 else -1)) for x in np.linspace(hx0 - 0.02, hx1 + 0.02, 8)]
            P.append(sweep(f'lh{v}{s}{j}', pts, lambda t: [(math.cos(q) * 0.0028, math.sin(q) * 0.006) for q in np.linspace(0, TAU, 5, endpoint=False)], n=6, up=(0, 1, 0)))
        lb = join(P[-(len(xs) + len(ys)):], f'lb{v}{s}')
        P = P[:-(len(xs) + len(ys))] + [lb]
    bam = join(P, f'bam{v}')
    hard(bam, M_BAMBOO, lambda g, n: hexmix(0x6a5a3a, 0xa08a5a, smooth(-0.5, 0.5, nz(g * [1, 4, 1], 300, 510 + v)) * 0.7 + 0.3 * smooth(0.0, 0.8, n[:, 2] * np.sign(g[:, 2]))))
    ties = []
    for s in (1, -1):
        for k in range(6):
            x = r.uniform(hx0 + 0.03, hx1 - 0.03); y = r.uniform(hy0 + 0.04, hy1 - 0.04)
            x = hx0 + 0.02 + round((x - hx0 - 0.02) / 0.042) * 0.042; y = hy0 + 0.03 + round((y - hy0 - 0.03) / 0.05) * 0.05
            ties.append(coil(f'tie{v}{s}{k}', (s * x, y, s * (float(zf(y)) - 0.024)), (1, 1, 0), 0.012, 0.0075, 0.0016, 2, col=(0x8a6a34, 0xc8a460)))
        for k in range(7):    # clay still clinging to the lath in lumps
            x = r.uniform(hx0 + 0.02, hx1 - 0.02); y = r.uniform(hy0 + 0.02, hy1 - 0.02)
            cl = ellipsoid(f'clay{v}{s}{k}', (s * x, y, s * (float(zf(y)) - 0.024)), (r.uniform(0.01, 0.025), r.uniform(0.008, 0.02), 0.008), None, 3)
            displace(cl, lambda g, n: nz(g, 200, 520 + k) * 0.003)
            ties.append(hard(cl, M_WOOD, lambda g, n: hexmix(0x7a6244, 0xa48a66, smooth(-0.5, 0.5, nz(g, 300, 521)))))
        for k in range(16):    # straw ends out of the broken clay at the rim
            a = r.uniform(0, TAU)
            cx, cy = (hx0 + hx1) / 2, (hy0 + hy1) / 2
            ex, ey = cx + math.cos(a) * (hx1 - hx0) * 0.47, cy + math.sin(a) * (hy1 - hy0) * 0.47
            p0 = (s * ex, ey, s * (float(zf(ey)) - 0.02)); p1 = (s * (ex - math.cos(a) * 0.03), ey - math.sin(a) * 0.03 + 0.01, s * (float(zf(ey)) - 0.005))
            ties.append(hard(sweep(f'sw{v}{s}{k}', [p0, ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 0.004, (p0[2] + p1[2]) / 2), p1], lambda t: [(math.cos(q) * 0.0014, math.sin(q) * 0.0014) for q in np.linspace(0, TAU, 3, endpoint=False)], n=4), M_STRAW, lambda g, n: hexmix(0xb89a50, 0xe0c880, smooth(-0.5, 0.5, nz(g, 600, 522)))))
    return join([bam] + ties, f'lath{v}')
OUT += [lath(0), lath(2)]

# --------------------------------------------------------------------------- the footing and the cap
CAP = []
ft = box('footing', (0, 0.14, 0), (1.0, 0.28, 0.56), None)
from_dice = ft
bm = bmesh.new(); bm.from_mesh(ft.data)
for _ in range(5):
    le = [e for e in bm.edges if e.calc_length() > 0.07]
    if not le: break
    bmesh.ops.subdivide_edges(bm, edges=le, cuts=1, use_grid_fill=True)
bm.to_mesh(ft.data); bm.free()
displace(ft, lambda g, n: (np.sin(TAU * g[:, 0] * 4) * 0.004 + nz(np.stack([np.cos(TAU * g[:, 0]) * 0.16, g[:, 1], g[:, 2] + np.sin(TAU * g[:, 0]) * 0.16], 1), 30, 530) * 0.006) * (np.abs(g[:, 0]) < 0.49))
hard(ft, M_WOOD, lambda g, n: hexmix(0x5a4a34, 0x7a6448, smooth(-0.5, 0.5, nz(g, 60, 531))) + (C(0x3e4a26) - C(0x5a4a34)) * (smooth(0.4, 0.7, nz(g, 20, 532)) * smooth(0.12, 0.26, g[:, 1]) * 0.6)[:, None])
CAP.append(ft)
rs = random.Random(9)
for sz in (-1, 1):
    for k in range(5):
        x = -0.4 + k * 0.2 + rs.uniform(-0.02, 0.02)
        st_ = blob(f'stone{sz}{k}', lambda a, b, c: (a, b, c), 5)
        rx, ry, rz = rs.uniform(0.06, 0.1), rs.uniform(0.07, 0.13), rs.uniform(0.05, 0.075)
        warp(st_, lambda g, x=x, sz=sz, rx=rx, ry=ry, rz=rz: np.stack([x + g[:, 0] * rx, 0.12 + g[:, 1] * ry * (1 - 0.25 * (g[:, 1] < 0)), sz * 0.27 + g[:, 2] * rz * (1 - 0.3 * (g[:, 2] * sz < 0))], 1))
        displace(st_, lambda g, n, k=k: nz(g, 14, 540 + k) * 0.018 + nz(g, 40, 545 + k) * 0.006 + nz(g, 120, 541) * 0.0015)
        tone = [0x7a7468, 0x8a8070, 0x6a665e, 0x948a78][(k * 3 + (sz > 0)) % 4]
        def scol(g, n, tone=tone, k=k):
            c = hexmix(tone, 0xb0a898, smooth(-0.5, 0.5, nz(g, 70, 542 + k)) * 0.45)
            c = c + (C(0x5a6a3a) - c) * (smooth(0.0, 0.8, n[:, 1]) * smooth(0.35, 0.65, nz(g, 30, 543 + k)) * 0.8)[:, None]
            return c + (C(0xa0a050) - c) * (smooth(0.62, 0.7, nz(g, 120, 544 + k)) * 0.6)[:, None]     # lichen
        CAP.append(hard(st_, M_BONE, scol))
# the beam under the roof
bm_ = box('beam', (0, Y1 + 0.015, 0), (1.0, 0.07, 0.48), None)
bm2 = bmesh.new(); bm2.from_mesh(bm_.data)
for _ in range(4):
    le = [e for e in bm2.edges if e.calc_length() > 0.12]
    if not le: break
    bmesh.ops.subdivide_edges(bm2, edges=le, cuts=1, use_grid_fill=True)
bm2.to_mesh(bm_.data); bm2.free()
CAP.append(hard(bm_, M_WOOD, lambda g, n: hexmix(0x3a2e24, 0x5a4a3c, smooth(-0.5, 0.5, nz(g * [0.2, 1, 1], 80, 550)))))
# the roof: two slopes from the ridge down to the eaves
RY, EY, EZ = Y1 + 0.26, Y1 + 0.06, 0.42
def slope_pt(x, t, sz, lift=0.0):
    """a point on the slope: t 0 at the ridge, 1 at the eave"""
    return (x, RY + (EY - RY) * t + lift + 0.012 * math.sin(t * math.pi), sz * (0.02 + (EZ - 0.02) * t))
NT = 6
for sz in (-1, 1):
    # the concave flat tiles in four courses, each course's lower edge lifted over the next
    rows = []
    for c in range(4):
        for tt in np.linspace(0, 1, 3):
            t = (c + tt * 0.96) / 4
            row = []
            for x in np.linspace(-0.5, 0.5, NT * 4 + 1):
                ph = (x + 0.5) * NT
                sag = -0.018 * math.sin(math.pi * (ph % 1.0))
                row.append(slope_pt(x, t, sz, sag + 0.01 * tt))
            rows.append(row)
    sheet = grid_mesh(f'flat{sz}', rows)
    if (get_nor(sheet)[:, 1].mean() < 0): flip(sheet)
    solidify(sheet, 0.012, -1.0)
    def tcol(g, n, sz=sz):
        c = hexmix(0x34383f, 0x50545c, smooth(-0.5, 0.5, nz(np.stack([np.cos(TAU * g[:, 0]) * 0.16, g[:, 1], g[:, 2] + np.sin(TAU * g[:, 0]) * 0.16], 1), 40, 560)))
        c = c + (C(0xa0a058) - c) * (smooth(0.6, 0.7, nz(g, 70, 561)) * 0.7)[:, None]
        return c + (C(0x3a4a2a) - c) * (smooth(-0.002, -0.01, g[:, 1] - (RY + (EY - RY) * np.abs(g[:, 2]) / EZ)) * 0.5)[:, None]
    CAP.append(hard(sheet, M_BONE, tcol))
    # the round tiles over the joints, a disc at each eave end with a raised comma crest
    for i in range(NT + 1):
        x = -0.5 + i / NT
        if abs(x) > 0.499: x = math.copysign(0.4995, x)
        pts = [slope_pt(x, t, sz, 0.004) for t in np.linspace(0, 1.0, 8)]
        half = 1.0 if abs(abs(x) - 0.4995) > 1e-3 else 0.5
        rt = sweep(f'rt{sz}{i}', pts, lambda t: [(math.cos(q) * 0.028, math.sin(q) * 0.024) for q in np.linspace(0, math.pi, 6)] + [(math.cos(q) * 0.018, math.sin(q) * 0.016) for q in np.linspace(math.pi, 0, 4)], n=8)
        if half < 1:
            bmh = bmesh.new(); bmh.from_mesh(rt.data)
            r_ = bmesh.ops.bisect_plane(bmh, geom=bmh.verts[:] + bmh.edges[:] + bmh.faces[:], plane_co=V(math.copysign(0.5, x), 0, 0), plane_no=V(math.copysign(1, x), 0, 0), dist=1e-6, clear_outer=True)
            bmesh.ops.holes_fill(bmh, edges=[e for e in bmh.edges if e.is_boundary])
            bmh.to_mesh(rt.data); bmh.free(); rt.data.update(); recalc(rt)
        CAP.append(hard(rt, M_BONE, lambda g, n: hexmix(0x30343a, 0x4c5058, smooth(-0.5, 0.5, nz(g, 60, 570 + i))) + (C(0xa8a85a) - C(0x50545c)) * (smooth(0.62, 0.72, nz(g, 90, 571)) * 0.6)[:, None]))
        if half == 1:
            e = slope_pt(x, 1.0, sz, 0.004)
            dc = cyl(f'disc{sz}{i}', (x, e[1] + 0.008, e[2] + sz * 0.006), 0.031, 0.016, 14, look((0, 0, sz)), 0.002)
            def dcol(g, n, x=x, ey=e[1] + 0.008):
                a = np.arctan2(g[:, 1] - ey, g[:, 0] - x); rr = np.hypot(g[:, 1] - ey, g[:, 0] - x)
                tomoe = smooth(0.006, 0.0, np.abs(rr - 0.012 - 0.006 * np.mod(a * 3 / TAU, 1.0))) * (np.abs(n[:, 2]) > 0.6)
                c = hexmix(0x2e3238, 0x464a52, smooth(-0.5, 0.5, nz(g, 200, 575)))
                return c + (C(0x7a7e86) - c) * (tomoe * 0.8)[:, None] + (C(0x8a8a50) - c) * (smooth(0.026, 0.031, rr) * 0.2)[:, None]
            CAP.append(hard(dc, M_BONE, dcol))
# the ridge: stacked flat ridge tiles and a round one over them
for k, (h, w) in enumerate([(0.03, 0.15), (0.025, 0.13), (0.025, 0.11)]):
    rb = box(f'noshi{k}', (0, RY - 0.03 + k * 0.026, 0), (1.0, h, w), None, 0.004, 1)
    CAP.append(hard(rb, M_BONE, lambda g, n, k=k: hexmix(0x2e3238, 0x464a52, smooth(-0.5, 0.5, nz(g, 60, 580 + k)))))
rr_ = cyl('ridge', (0, RY + 0.06, 0), 0.05, 1.0, 12, None, 0.0, axis='x')
CAP.append(hard(rr_, M_BONE, lambda g, n: hexmix(0x30343a, 0x4a4e56, smooth(-0.5, 0.5, nz(g, 60, 590))) + (C(0xa0a058) - C(0x50545c)) * (smooth(0.62, 0.72, nz(g, 80, 591)) * 0.5)[:, None]))
cap = join(CAP, 'cap')
OUT.append(cap)

# --------------------------------------------------------------------------- the face (v 1) and the swell patch
F = []
for ex in (-0.27, 0.27):
    ey = 1.22; z0 = float(zf(ey))
    for k, (c_, r_) in enumerate([((ex, ey + 0.036, z0 + 0.008), (0.12, 0.04, 0.045)), ((ex, ey - 0.038, z0 + 0.006), (0.11, 0.036, 0.043))]):
        # the lids: plaster swollen out of the wall in two fat lids, almost meeting over the eye
        ld = ellipsoid(f'lid{ex}{k}', c_, r_, None, 8)
        displace(ld, lambda g, n: nz(g, 120, 600) * 0.0015 + np.sin((g[:, 1] - ey) * 300) * 0.0006)
        def lcol(g, n, ex=ex, ey=ey):
            c = hexmix(0xe8e2d2, 0xf6f2e8, smooth(-0.5, 0.5, nz(g, 80, 601)))
            f1, f2 = cells(g, 160, 602)
            c = c + (C(0x5a4a3a) - c) * (smooth(0.04, 0.0, f2 - f1) * 0.5)[:, None]
            return c + (C(0xb09068) - c) * (smooth(0.03, 0.005, np.abs(g[:, 1] - ey)) * 0.6)[:, None]
        F.append(hard(ld, M_LIME, lcol))
    F.append(eyeball(f'eye{ex}', (ex, ey, z0), 0.045, (-ex * 0.8, 0.05, 1.0), iris=0x4a3222, iris2=0x1a100a, pupil='round', side=(1, 0, 0), white=0xe8dcc4, veins=0.8, res=5, ir=0.5))
face = join(F, 'face')
OUT.append(face)
rows = [[(x, y, float(zf(y))) for x in np.linspace(SW[0], SW[1], 13)] for y in np.linspace(SW[2], SW[3], 13)]
sw = grid_mesh('swell', rows)
if get_nor(sw)[:, 2].mean() < 0: flip(sw)
uvl = sw.data.uv_layers.new(name='decal')
co = get_co(sw)
for poly in sw.data.polygons:
    for li in poly.loop_indices:
        p = co[sw.data.loops[li].vertex_index]
        uvl.data[li].uv = ((0 + (p[0] + 0.5)) / 4.0, (p[1] - Y0) / (Y1 - Y0))
shade(sw); paint(sw, lambda g, n: C(0xf0ebdf, len(g))); give(sw, M_LIME)
OUT.append(sw)
finish(OUT, 2048, 768, 'yk_nurikabe', spikes=0.6)
