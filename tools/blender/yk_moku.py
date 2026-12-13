"""
MOKUMOKUREN (yk_tsukumo.ts, buildMoku): four old shoji in two tracks between a grooved sill and a lintel, two square
posts. Parts, in the rig's frame (the run 2 m wide along x, its face to +z):
  'frame'  the wood: sill worn hollow by feet with its two runner grooves, lintel furred with dust, posts split and
           rotting at the foot with old square nails, each panel's stiles and rails and its kumiko lattice (one bar
           broken and hanging); the flesh: twelve sockets of sallow skin pushed through tears in the paper (the eyes
           and upper lids are the code's, they move), a lower lid with lashes, and one pane holding a mouth of a
           person's lips and crowded teeth over a dark throat
  'paper'  the washi pane by pane: yellowed, fibrous, water-stained, patched with cut cherry blossoms, torn open
           in places with curled flaps, blood soaked out into the fibres round the eyes and run down
  'eye'    one wet bloodshot eye at the origin looking +z (the code puts it in each of the twelve eye parts)
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from ykit import *

reset(20); mats(globals())
M_WV = material('m_woodv', grain=(240, 0.1), ao=(0.012, 0.6), wear=(0.52, 0.6, 0.35), cav=0.1, surf='wood', streak=('y', 6, 260, 0.22))
M_WH = material('m_woodh', grain=(240, 0.1), ao=(0.012, 0.6), wear=(0.52, 0.6, 0.35), cav=0.1, surf='wood', streak=('x', 6, 260, 0.22))
M_WASHI = material('m_washi', grain=(320, 0.08), ao=(0.01, 0.4), fleck=(420, 0.8, 0.3, 0xfff8e8), cav=0.03, surf='paper', streak=('y', 40, 900, 0.08))
rng = random.Random(5)

MK_W, MK_H, MK_Y0, COLS, ROWS = 0.45, 1.62, 0.1, 3, 8
CW, CH = (MK_W - 0.07) / COLS, (MK_H - 0.07) / ROWS
def cell(j, col, row):
    x0 = -0.9 + j * MK_W + 0.035
    return x0 + (col + 0.5) * CW, MK_Y0 + 0.035 + (row + 0.5) * CH
def eye_at(i, j):
    col = 0 if (i + j) % 2 else (2 if i % 2 else 1)
    return cell(j, col, [1, 4, 6][i] - (j % 2))
def pz(j):
    return -0.035 if j % 2 else 0.035
ER = 0.034
EYES = {}
for i in range(3):
    for j in range(4):
        x, y = eye_at(i, j)
        EYES[(j, round((x - (-0.9 + j * MK_W + 0.035)) / CW - 0.5), round((y - MK_Y0 - 0.035) / CH - 0.5))] = (x, y)
MOUTH = (1, 1, 2)
TORN = {(0, 2, 6), (0, 0, 3), (1, 2, 5), (2, 0, 1), (2, 1, 7), (3, 2, 2), (3, 0, 6), (1, 0, 0)}
PATCH = {(0, 1, 2), (1, 2, 1), (2, 2, 4), (3, 1, 3), (3, 2, 7), (1, 1, 6)}

def dice(ob, step):
    """split every edge longer than step (so long faces carry colour and bend with a warp)"""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for _ in range(7):
        long_e = [e for e in bm.edges if e.calc_length() > step]
        if not long_e: break
        bmesh.ops.subdivide_edges(bm, edges=long_e, cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    return ob

def wood(name, c, s, mat, cols, seed, worn=1.0, cracks=0, step=0.1):
    """a beam: a bevelled box diced fine enough to carry its own colour and dents, the edges rounded by hands"""
    ob = box(name, c, s, None, min(s) * 0.12, 2 if step < 0.5 else 1)
    apply_mods(ob)
    dice(ob, step)
    cc = np.asarray(c, float)
    def d(g, n):
        k = nz(g, 50, seed) * 0.0012 * worn + nz(g, 180, seed + 1) * 0.0004
        for q in range(cracks):
            a = rng.uniform(-0.4, 0.4)
            k = k - np.exp(-((g[:, 0] - cc[0] - a * s[0] * 0.8 + 0.004 * np.sin(g[:, 1] * 30)) / 0.0018) ** 2) * 0.003 * smooth(0.3, 0.6, nz(g, 6, seed + q))
        return k
    displace(ob, d)
    c0, c1 = cols
    def col(g, n):
        c_ = hexmix(c0, c1, smooth(-0.6, 0.6, nz(g, 30, seed + 3)) * 0.6 + 0.4 * smooth(-0.3, 0.6, n[:, 1]))
        return c_ + (C(0x2a1e14) - c_) * (smooth(0.35, 0.7, nz(g, 14, seed + 4)) * 0.35)[:, None]
    shade(ob, 0.9); paint(ob, col, edge=lambda g, n: np.tile(np.asarray(hexmix(c1, 0xd8c0a0, 0.4)).reshape(-1, 3)[0], (len(g), 1))); give(ob, mat)
    return ob

def torus(name, cx, cy, z, R1, R2, rr, rz, NA=32, NB=8, fn=None):
    """an elliptical ring of flesh round (cx, cy) in the x-y plane, its tube rr across and rz deep, facing +z"""
    rows = []
    for i in range(NA):
        a = i / NA * 2 * math.pi
        ring = []
        for k in range(NB):
            b = k / NB * 2 * math.pi
            f = fn(a) if fn else 1.0
            rx = (R1 + math.cos(b) * rr * f) * math.cos(a); ry = (R2 + math.cos(b) * rr * f) * math.sin(a)
            ring.append((cx + rx, cy + ry, z + math.sin(b) * rz * f))
        rows.append(ring)
    ob = grid_mesh(name, rows, close_u=True, close_v=True)
    recalc(ob)
    return ob

FR = []
# the sill: worn hollow along the middle where feet crossed it, two grooves the panels run in
sill = wood('sill', (0, 0.05, 0), (2.02, 0.1, 0.16), M_WH, (0x5a4028, 0x8a6a48), 11, cracks=0, step=0.05)
g = get_co(sill)
g[:, 1] = g[:, 1] - np.exp(-(g[:, 0] / 0.5) ** 2) * 0.004 * smooth(0.06, 0.1, g[:, 1])
set_co(sill, g)
for z in (-0.035, 0.035):
    boolean(sill, dice(box(f'groove{z}', (0, 0.098, z), (1.92, 0.02, 0.022), None), 0.04))
FR.append(sill)
# the lintel, dust thick on its top
lin = wood('lintel', (0, MK_Y0 + MK_H + 0.06, 0), (2.02, 0.1, 0.16), M_WH, (0x4e3824, 0x7a5a3a), 12, step=0.08)
paint(lin, lambda g, n: hexmix(0x4e3824, 0x7a5a3a, smooth(-0.6, 0.6, nz(g, 30, 13))) + (C(0x8a8478) - hexmix(0x4e3824, 0x7a5a3a, 0.5)) * (smooth(0.7, 0.95, n[:, 1]) * (0.45 + 0.1 * smooth(-0.5, 0.5, nz(g, 40, 14))))[:, None], edge=lambda g, n: C(0x9a7a58, len(g)))
for z in (-0.035, 0.035):
    boolean(lin, dice(box(f'lgroove{z}', (0, MK_Y0 + MK_H + 0.01, z), (1.92, 0.024, 0.024), None), 0.04))
FR.append(lin)
# the posts: split along the grain, rotten and dark at the foot, nails rusted into them
for x in (-0.98, 0.98):
    po = wood(f'post{x}', (x, (MK_Y0 + MK_H + 0.12) / 2, 0), (0.11, MK_Y0 + MK_H + 0.12, 0.13), M_WV, (0x4a3220, 0x765436), 14 + int(x > 0), cracks=2, step=0.05)
    def pcol(g, n, x=x):
        c_ = hexmix(0x4a3220, 0x765436, smooth(-0.6, 0.6, nz(g, 30, 15)) * 0.7 + 0.3 * smooth(-0.3, 0.6, n[:, 1]))
        rot = smooth(0.35, 0.0, g[:, 1] + nz(g, 20, 16) * 0.06)
        c_ = c_ + (C(0x1e140c) - c_) * (rot * 0.8)[:, None]
        return c_ + (C(0x3a4a34) - c_) * (rot * smooth(0.2, 0.6, nz(g, 60, 17)) * 0.5)[:, None]
    paint(po, pcol, edge=lambda g, n: C(0x8a6a48, len(g)))
    g = get_co(po)
    g[:, 0] = g[:, 0] + (g[:, 0] - x) * (-0.18 * smooth(0.25, 0.0, g[:, 1]) * smooth(0.0, 0.6, nz(g, 25, 18) + 0.5))
    set_co(po, g)
    FR.append(po)
    for k in range(3):
        ny = 0.4 + k * 0.55 + rng.uniform(-0.05, 0.05)
        nl = box(f'nail{x}{k}', (x - np.sign(x) * 0.056, ny, rng.uniform(-0.03, 0.03)), (0.008, 0.009, 0.009), None, 0.0015, 1)
        FR.append(hard(nl, M_IRON, lambda g, n: hexmix(0x3a2214, 0x7a4a24, smooth(-0.5, 0.5, nz(g, 600, 19)))))

# --------------------------------------------------------------------------- the panels
PAPER = []
FLESH = []
def pane_paper(j, col, row, kind):
    """one pane of washi on the back of the lattice: flat (bowed a little), or torn round a hole"""
    cx, cy = cell(j, col, row); z = pz(j) - 0.006
    hx, hy = CW / 2, CH / 2
    name = f'pp{j}{col}{row}'
    if kind == 'plain':
        rows = [[(cx - hx + 2 * hx * a / 4, cy - hy + 2 * hy * b / 6, z) for a in range(5)] for b in range(7)]
        ob = grid_mesh(name, rows)
        g = get_co(ob)
        bow = (1 - ((g[:, 0] - cx) / hx) ** 2) * (1 - ((g[:, 1] - cy) / hy) ** 2)
        g[:, 2] = g[:, 2] - bow * 0.0025
        set_co(ob, g)
    else:
        M_ = 20; NR = 4
        hr = ER * 1.42 if kind == 'eye' else (hx * 0.8 if kind == 'mouth' else min(hx, hy) * rng.uniform(0.5, 0.75))
        sq = (0.8, 0.8) if kind == 'eye' else ((1.0, 0.45) if kind == 'mouth' else (1.0, rng.uniform(0.9, 1.4)))
        ph = rng.uniform(0, 6)
        rows = []
        for r in range(NR + 1):
            t = r / NR
            ring = []
            for k in range(M_):
                a = k / M_ * 2 * math.pi
                ca, sa = math.cos(a), math.sin(a)
                s_ = min(hx / max(abs(ca), 1e-6), hy / max(abs(sa), 1e-6))
                jag = 1 + 0.22 * math.sin(a * 5 + ph) * math.sin(a * 3 - ph) + 0.12 * math.sin(a * 13 + ph * 2)
                hxr, hyr = ca * hr * jag * sq[0], sa * hr * jag * sq[1]
                ex_, ey_ = ca * s_, sa * s_
                px = cx + ex_ + (hxr - ex_) * t; py = cy + ey_ + (hyr - ey_) * t
                lift = 0.0
                if kind == 'eye': lift = smooth(0.4, 1.0, t) * 0.012      # pushed out by the socket behind it
                elif kind == 'torn': lift = smooth(0.7, 1.0, t) * 0.004 * (1 + math.sin(a * 3 + ph))
                ring.append((px, py, z + lift))
            rows.append(ring)
        ob = grid_mesh(name, rows, close_u=True)
    if get_nor(ob)[:, 2].mean() < 0: flip(ob)
    PAPER.append(ob)
    return ob

for j in range(4):
    z = pz(j); x0 = -0.9 + j * MK_W; xc = x0 + MK_W / 2
    tone = [(0x9a7a52, 0xc4a478), (0x8e7048, 0xbc9c70), (0xa2825a, 0xccac80), (0x947450, 0xc0a074)][j]
    for x in (x0 + 0.0175, x0 + MK_W - 0.0175):
        FR.append(wood(f'stile{j}{x:.3f}', (x, MK_Y0 + MK_H / 2, z), (0.035, MK_H, 0.03), M_WV, tone, 20 + j, step=0.3))
    FR.append(wood(f'brail{j}', (xc, MK_Y0 + 0.03, z), (MK_W - 0.07, 0.06, 0.03), M_WH, tone, 24 + j))
    FR.append(wood(f'trail{j}', (xc, MK_Y0 + MK_H - 0.0175, z), (MK_W - 0.07, 0.035, 0.03), M_WH, tone, 28 + j))
    # the kumiko: three across by eight up, lap-jointed; one bar of the third panel snapped and hanging
    mixh = lambda a, b, t: sum(int(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t) << sh for sh in (16, 8, 0))
    kt = (mixh(tone[0], 0xd8c098, 0.3), mixh(tone[1], 0xe8d0a8, 0.3))
    for k in range(1, COLS):
        x = x0 + 0.035 + k * CW
        y0, y1 = MK_Y0 + 0.035, MK_Y0 + MK_H - 0.035
        if j == 2 and k == 1:
            FR.append(wood(f'kv{j}{k}a', (x, (y0 + 0.62 + y0) / 2, z + 0.004), (0.011, 0.62, 0.016), M_WV, kt, 40 + j * 3 + k, step=3.0))
            FR.append(wood(f'kv{j}{k}b', (x, (y0 + 0.86 + y1) / 2 - 0.0, z + 0.004), (0.011, y1 - y0 - 0.86, 0.016), M_WV, kt, 50 + j * 3 + k, step=3.0))
            br = wood(f'kv{j}{k}c', (0, 0, 0), (0.011, 0.2, 0.016), M_WV, kt, 60, step=3.0)
            xform(br, M(T(x + 0.03, y0 + 0.62 + 0.02, z + 0.02), RZ(-0.5), RX(0.25), T(0, -0.1, 0)))
            FR.append(br)
        else:
            FR.append(wood(f'kv{j}{k}', (x, (y0 + y1) / 2, z + 0.004), (0.011, y1 - y0, 0.016), M_WV, kt, 40 + j * 3 + k, step=0.8))
    for r in range(1, ROWS):
        y = MK_Y0 + 0.035 + r * CH
        FR.append(wood(f'kh{j}{r}', (xc, y, z + 0.004), (MK_W - 0.07, 0.011, 0.016), M_WH, kt, 70 + j * 9 + r, step=3.0))
    for col in range(COLS):
        for row in range(ROWS):
            key = (j, col, row)
            kind = 'eye' if key in EYES else 'mouth' if key == MOUTH else 'torn' if key in TORN else 'plain'
            pane_paper(j, col, row, kind)
            cx, cy = cell(j, col, row); zz = z - 0.006
            if kind == 'torn':
                # a flap of paper torn back off the hole, curling toward the room, and the dark of the house behind
                a = rng.uniform(-1.2, 1.2) - math.pi / 2
                hr = min(CW, CH) * 0.3
                p0 = (cx + math.cos(a) * hr, cy + math.sin(a) * hr, zz)
                d = (math.cos(a), math.sin(a))
                pts = [p0, (p0[0] + d[0] * 0.01, p0[1] + d[1] * 0.01 - 0.008, zz + 0.016), (p0[0] + d[0] * 0.012, p0[1] + d[1] * 0.012 - 0.026, zz + 0.03), (p0[0] + d[0] * 0.004, p0[1] - 0.04, zz + 0.034)]
                fl = sweep(f'flap{j}{col}{row}', pts, lambda t: [(-0.018 * (1 - 0.5 * t), 0), (0.018 * (1 - 0.6 * t), 0)], n=10, up=(0, 0, 1), caps=False)
                PAPER.append(fl)
                FR.append(hard(box(f'dark{j}{col}{row}', (cx, cy, zz - 0.035), (CW * 0.98, CH * 0.98, 0.004), None), M_WOOD, lambda g, n: C(0x0c0808, len(g))))
            if kind == 'eye':
                # the socket: sallow skin bulged through the tear, puffy, veined, red at the rim; the lower lid
                ex, ey = EYES[key]
                so = torus(f'sock{j}{col}{row}', ex, ey, zz + 0.004, ER * 1.34, ER * 1.12, ER * 0.42, ER * 0.34, 24, 7, lambda a: 1 + 0.18 * math.sin(a * 3 + ex * 20))
                displace(so, lambda g, n: nz(g, 260, 80) * 0.0012 + np.sin(np.arctan2(g[:, 1] - ey, g[:, 0] - ex) * 7) * 0.0008)
                def sock_col(g, n, ex=ex, ey=ey):
                    rr = np.hypot((g[:, 0] - ex) / 1.0, (g[:, 1] - ey) / 0.82) / ER
                    c_ = hexmix(0xb8a088, 0xd8c0a8, smooth(-0.5, 0.5, nz(g, 200, 81)))
                    c_ = c_ + (C(0x8a3030) - c_) * (smooth(1.45, 1.05, rr) * 0.7)[:, None]
                    f1, f2 = cells(g, 300, 82)
                    return c_ + (C(0x7a2a3a) - c_) * (smooth(0.06, 0.0, f2 - f1) * 0.35)[:, None]
                FLESH.append(hard(so, M_SKIN, sock_col))
                # the lower lid and its short lashes
                lid_pts = [(ex + math.cos(a) * ER * 1.02, ey + math.sin(a) * ER * 0.86, zz + 0.012 + 0.006 * math.sin(a + math.pi) ) for a in np.linspace(math.pi * 1.08, math.pi * 1.92, 10)]
                ll = sweep(f'llid{j}{col}{row}', lid_pts, lambda t: [(math.cos(q) * 0.0042 * math.sin(t * math.pi) ** 0.5 + 0.0005, math.sin(q) * 0.0035 * math.sin(t * math.pi) ** 0.5 + 0.0005) for q in np.linspace(0, 2 * math.pi, 7, endpoint=False)], n=16)
                FLESH.append(hard(ll, M_SKIN, lambda g, n: hexmix(0x9a5a50, 0xc89888, smooth(-0.5, 0.5, nz(g, 300, 83)))))
                lash = []
                for q in range(5):
                    a = math.pi * (1.18 + q * 0.13)
                    b0 = (ex + math.cos(a) * ER * 1.06, ey + math.sin(a) * ER * 0.92, zz + 0.016)
                    lash.append(sweep(f'lash{j}{col}{row}{q}', [b0, (b0[0] + math.cos(a) * 0.004, b0[1] + math.sin(a) * 0.006, b0[2] + 0.006), (b0[0] + math.cos(a) * 0.009, b0[1] + math.sin(a) * 0.009, b0[2] + 0.008)], lambda t: [(math.cos(q_) * 0.0006 * (1 - t * 0.8), math.sin(q_) * 0.0006 * (1 - t * 0.8)) for q_ in np.linspace(0, 2 * math.pi, 3, endpoint=False)], n=5))
                FLESH.append(hard(join(lash, f'lashes{j}{col}{row}'), M_HAIR, lambda g, n: C(0x140c08, len(g))))
            if kind == 'mouth':
                # lips pressed to the tear from behind, parted on crowded teeth; a throat behind
                lp = torus('lips', cx, cy, zz - 0.002, CW * 0.3, CH * 0.075, CH * 0.06, 0.009, 36, 9, lambda a: 1 + 0.35 * math.sin(a) ** 2)
                displace(lp, lambda g, n: np.abs(np.sin(g[:, 0] * 700)) * 0.0006 + nz(g, 300, 84) * 0.0008)
                FLESH.append(hard(lp, M_SKIN, lambda g, n, cy=cy: hexmix(0xa06a62, 0xc89a90, smooth(-0.5, 0.5, nz(g, 200, 85))) + (C(0x6a2a2a) - C(0xa06a62)) * (smooth(0.012, 0.004, np.abs(g[:, 1] - cy)) * 0.6)[:, None]))
                FLESH.append(teeth_row('mteethU', lambda t, cx=cx, cy=cy, zz=zz: (cx - CW * 0.24 + t * CW * 0.48, cy + 0.009, zz - 0.004 - math.sin(t * math.pi) * 0.004), 10, (0, -1, 0.15), 0.013, 0.0055, 91, gaps=(3,)))
                FLESH.append(teeth_row('mteethL', lambda t, cx=cx, cy=cy, zz=zz: (cx - CW * 0.22 + t * CW * 0.44, cy - 0.009, zz - 0.004 - math.sin(t * math.pi) * 0.004), 9, (0, 1, 0.15), 0.011, 0.005, 92, gaps=(5, 6)))
                th = ellipsoid('throat', (cx, cy, zz - 0.03), (CW * 0.3, CH * 0.12, 0.025), None, 8)
                FLESH.append(hard(th, M_FLESH, lambda g, n: hexmix(0x140406, 0x3a1014, smooth(-0.5, 0.5, nz(g, 200, 86)))))

def paper_col(g, n):
    x, y = g[:, 0], g[:, 1]
    c = hexmix(0xe8dcc0, 0xf8f0dc, smooth(-0.5, 0.5, nz(g, 40, 100)))
    # yellowed from the bottom, browned at the top where the lamp smoke went
    c = c + (C(0xc8a878) - c) * (smooth(0.9, 0.1, y) * 0.35 + smooth(1.3, 1.7, y) * 0.4)[:, None]
    # water stains: tide lines with a darker rim
    for (sx, sy, r) in [(-0.62, 0.42, 0.16), (0.3, 1.25, 0.12), (0.72, 0.3, 0.2), (-0.15, 0.9, 0.1)]:
        d = np.hypot(x - sx, (y - sy) * 0.85) * (1 + 0.2 * nz(g, 8, int(sx * 10 + 40)))
        c = c + (C(0x9a7848) - c) * (np.exp(-((d - r) / 0.006) ** 2) * 0.55 + smooth(r, r * 0.3, d) * 0.15)[:, None]
    # the blossoms cut from new paper to patch old holes
    for key in PATCH:
        cx, cy = cell(*key)
        a = np.arctan2(y - cy, x - cx); rr = np.hypot(x - cx, y - cy)
        petal = 0.032 * (0.7 + 0.3 * np.abs(np.cos(a * 2.5))) - 0.006 * (np.abs(np.cos(a * 2.5)) > 0.98)
        m = smooth(0.0015, -0.0015, rr - petal) * (np.abs(n[:, 2]) > 0.5)
        c = c + (C(0xfffaf0) - c) * (m * 0.85)[:, None]
    # blood soaked out into the fibres round each eye, run down the paper in a thread or two
    for (ex, ey) in EYES.values():
        rr = np.hypot(x - ex, (y - ey) * 1.2) * (1 + 0.25 * nz(g, 90, int(ex * 100 + ey * 50)))
        b = smooth(ER * 2.4, ER * 1.3, rr) * 0.8
        for k in range(2):
            sx = ex + (k - 0.5) * ER * 1.2 + 0.004 * math.sin(ex * 50)
            Ld = 0.08 + 0.12 * abs(math.sin(ex * 31 + ey * 17 + k))
            t = np.clip((ey - ER * 0.9 - y) / Ld, 0, 1)
            b = np.maximum(b, np.exp(-((x - sx - 0.002 * np.sin(y * 80)) / (0.0018 + 0.003 * (1 - t))) ** 2) * (y < ey - ER * 0.9) * (1 - t) ** 0.7 * 0.9)
        c = c + (hexmix(0x8a4a3a, 0x4a1410, smooth(0.3, 0.9, b)) - c) * (smooth(0.05, 0.5, b) * 0.85)[:, None]
    # the backs (the house side) grey
    return c + (C(0x6a5e4c) - c) * (smooth(0.0, -0.5, n[:, 2]) * 0.4)[:, None]
paper = join(PAPER, 'paper')
shade(paper); paint(paper, paper_col); give(paper, M_WASHI)
frame = join(FR + FLESH, 'frame')

# the eye, for the code's twelve eye parts: looking +z, radius ER
eye = eyeball('eye', (0, 0, 0), ER, (0, 0, 1), iris=0x6a4228, iris2=0x2a160c, pupil='round', side=(1, 0, 0), white=0xf0e4d4, veins=0.85, res=5, ir=0.5)
finish([frame, paper, eye], 1024, 512, 'yk_moku')
