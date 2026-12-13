"""Thrown and slung things (items brick, noisemaker, flare, baseball, slingshot, sling), real size: fired clay with
mortar on it, a red twin-bell alarm clock taped up to ring, a road flare, a scuffed baseball with its red stitching, a
forked-branch slingshot with latex bands, and a plaited silk sling with its leather pouch."""
from fam_blunt import *
from ikit import _sring


def build_brick(key, clay=0xa8442a):
    setup(globals())
    HX, HZ, H = 0.1075, 0.051, 0.065
    r = 0.004
    pr = [(s, r, 0.0) for s in (0.3, 0.65, 0.9)]
    pr += [(1, r * (1 - math.sin(a)), r * (1 - math.cos(a))) for a in np.linspace(0, math.pi / 2, 3)]
    pr += [(1, 0.0, y) for y in np.linspace(r, H - r, 7)[1:-1]]
    pr += [(1, r * (1 - math.cos(a)), H - r + r * math.sin(a)) for a in np.linspace(0, math.pi / 2, 3)]
    pr += [(0.9, r, H), (0.74, r, H), (0.7, r, H - 0.009), (0.45, r, H - 0.011), (0.15, r, H - 0.011)]
    b = slathe('brick', HX, HZ, pr, 16, 72)
    def chips(g, n):
        cx = np.sign(g[:, 0]) * HX; cz = np.sign(g[:, 2]) * HZ
        corner = np.exp(-(((g[:, 0] - cx) / 0.018) ** 2 + ((g[:, 2] - cz) / 0.018) ** 2)) * (g[:, 1] > H * 0.5) * (g[:, 0] > 0) * (g[:, 2] > 0)
        return -0.006 * corner * smooth(0.0, 0.5, nz(g, 200, 1) + 0.3) - 0.0007 * smooth(0.3, 0.7, nz(g, 300, 2)) + 0.0004 * nz(g, 900, 3)
    displace(b, chips)
    shade(b, sharp=math.radians(55))
    def c(g, n):
        cc = lit(hexmix(clay, 0xc0603a, smooth(-0.5, 0.5, nz(g, 90, 4))), n, 0.75, 0.35)
        cc = mixc(cc, 0x5a2416, smooth(0.45, 0.8, nz(g, 50, 5)) * 0.5)
        cc = mixc(cc, 0xd8a078, (nz(g, 2500, 6) > 0.55) * 0.5)
        mortar = smooth(0.1, 0.5, nz(g, 70, 7, 2)) * ((g[:, 1] < 0.012) | (np.abs(n[:, 1]) < 0.5))
        cc = mixc(cc, 0xb8b0a0, mortar * 0.85)
        frog = (g[:, 1] < H - 0.004) & (n[:, 1] > 0.5) & (g[:, 1] > 0.02)
        return np.where(frog[:, None], cc * 0.78, cc)
    paint(b, c, edge=0xd88a60)
    give(b, M_('brick_clay', 'ceramic', None, grain=(900, 0.16), wear=(0.52, 0.6, 0.3)))
    finish_item([b], key, 384, 128)


def build_noisemaker(key, body=0xc0281c):
    setup(globals())
    R, D, YC = 0.047, 0.042, 0.062
    bd = lathe('body', [(0.0, -D / 2), (R * 0.8, -D / 2), (R * 0.97, -D / 2 + 0.004), (R, -D / 2 + 0.012), (R, D / 2 - 0.005), (R + 0.0025, D / 2 - 0.003),
                        (R + 0.0025, D / 2), (R - 0.004, D / 2 + 0.0012), (0.0, D / 2 + 0.0012)], 44)
    xform(bd, M(T(0, YC, 0), RX(math.pi / 2)))
    face = canvas(256, 256, 0xf0e8d4)
    for k in range(60):
        a = k / 60 * 2 * math.pi
        L = 0.07 if k % 5 == 0 else 0.03
        w = 0.012 if k % 5 == 0 else 0.006
        shape(face, lambda u, v, a=a, L=L, w=w: ((np.abs((u - 0.5) * math.cos(a) + (v - 0.5) * math.sin(a)) > 0.42 - L) & (np.abs((u - 0.5) * math.cos(a) + (v - 0.5) * math.sin(a)) < 0.42) & (np.abs(-(u - 0.5) * math.sin(a) + (v - 0.5) * math.cos(a)) < w)).astype(float), 0x1a1a1a)
    disc(face, 0.5, 0.5, 0.14, 0xe8dcc4)
    print_rows(face, 0.38, 0.62, 0.62, 0.66, 0x3a3a3a, 1, 2)
    img = decal_image(key + '_face', face)
    decal_uv_fn(bd, lambda p, n: (0.5 + p[0] / (2 * 0.0425), 0.5 - (p[1] - YC) / (2 * 0.0425)) if (n[2] > 0.8 and math.hypot(p[0], p[1] - YC) < 0.0425) else None)
    shade(bd, sharp=math.radians(50))
    def bc(g, n):
        c = lit(tint(body, g, 250, 0.1, 1), n, 0.7, 0.45)
        rim = (g[:, 2] > D / 2 - 0.004) & (np.hypot(g[:, 0], g[:, 1] - YC) > R - 0.005)
        c = np.where(rim[:, None], steelc(g, n, 0x9aa2aa, 0xe0e6ea, 2), c)
        fc = (n[:, 2] > 0.8) & (np.hypot(g[:, 0], g[:, 1] - YC) <= R - 0.005)
        return np.where(fc[:, None], C(0xf0e8d4, len(g)), c)
    paint(bd, bc, edge=0xf0b0a0)
    give(bd, M_('nm_body', 'paint', img, grain=(600, 0.05), wear=(0.515, 0.57, 0.8)))
    # hands over the face
    hs = []
    for nm, ang, L, w, col in (('hh', 2.2, 0.024, 0.0026, 0x1a1a1a), ('mh', 0.5, 0.036, 0.002, 0x1a1a1a), ('ah', -1.2, 0.03, 0.0012, 0xc8201c)):
        h = slab(nm, L / 2, w, 0.0008, r=0.0003, sq=4, cx=L / 2 - 0.004, n=16, caps=(0.5,), br=2)
        xform(h, M(T(0, YC, D / 2 + 0.0024), RZ(ang), RX(-math.pi / 2)))
        paint(h, lambda g, n, col=col: C(col, len(g)))
        hs.append(h)
    hub = cyl('hub', (0, YC, D / 2 + 0.0026), 0.0025, 0.0016, 12, axis='z')
    paint(hub, lambda g, n: steelc(g, n, 0x9a7a30, 0xd8b860, 3))
    hn = join(hs + [hub], 'hands')
    shade(hn)
    give(hn, M_PAINT)
    # the bells, the hammer between them, the carrying loop, feet, the winding keys behind
    mets = []
    for s in (1, -1):
        bl = lathe('bell%d' % s, [(0.0, 0.0), (0.024, 0.0), (0.0245, 0.002), (0.022, 0.008), (0.016, 0.016), (0.008, 0.0195), (0.0, 0.02)], 28)
        xform(bl, M(T(s * 0.03, YC + 0.042, -0.002), RZ(-s * math.radians(38))))
        mets.append(bl)
        ft = lathe('foot%d' % s, [(0.0, 0.0), (0.006, 0.0), (0.0068, 0.003), (0.004, 0.008), (0.0035, 0.018), (0.0, 0.018)], 14)
        xform(ft, T(s * 0.03, 0.0, 0.0))
        mets.append(ft)
        ky = slab('key%d' % s, 0.009, 0.0016, 0.012, r=0.002, sq=4, n=16, caps=(0.5,), br=2)
        xform(ky, M(T(s * 0.018, YC - 0.006, -D / 2 - 0.012), RX(math.pi / 2)))
        mets.append(ky)
        mets.append(cyl('kst%d' % s, (s * 0.018, YC, -D / 2 - 0.005), 0.0022, 0.012, 10, axis='z'))
    hm = rod('hammer', np.linspace(-0.0035, 0.0035, 3), lambda x: 0.002, 8)
    xform(hm, M(T(0, YC + 0.06, -0.002), RZ(math.pi / 2)))
    mets.append(hm)
    mets.append(ellipsoid('ball', (0, YC + 0.066, -0.002), (0.0035, 0.0035, 0.0035), n=3))
    lp = loop_ring('loop', 0.0, 0.0, 0.016, 0.016, 0.0016, 0.0016, n=24, m=8)
    xform(lp, M(T(0, YC + R + 0.006, 0), RX(math.pi / 2)))
    mets.append(lp)
    mt = join(mets, 'metal')
    shade(mt)
    paint(mt, lambda g, n: steelc(g, n, 0x8a929a, 0xdce2e6, 4), edge=0xf0f4f6)
    give(mt, M_CHROME)
    # the black tape round it holding the alarm on
    tp = lathe('tape', [(R + 0.0006, -0.007), (R + 0.0016, -0.0065), (R + 0.0016, 0.0065), (R + 0.0006, 0.007)], 44)
    xform(tp, M(T(0, YC, 0), RX(math.pi / 2), RZ(0.0)))
    shade(tp)
    paint(tp, lambda g, n: lit(hexmix(0x1a1a1c, 0x2e2e32, smooth(-0.3, 0.3, nz(g, 400, 5))), n, 0.62, 0.6), edge=0x5a5a5e)
    give(tp, M_('nm_tape', 'plastic', None, grain=(800, 0.06), wear=None))
    finish_item([bd, hn, mt, tp], key, 384, 160)


def build_flare(key, paper=0xc8201c):
    setup(globals())
    R = 0.0145
    tb = rod('tube', np.linspace(-0.15, 0.1, 26), lambda x: R, 28)
    art = canvas(128, 256, 0xf0ece0)
    rect(art, 0.0, 0.0, 1.0, 0.14, 0xe8a020); rect(art, 0.0, 0.86, 1.0, 1.0, 0xe8a020)
    print_rows(art, 0.08, 0.24, 0.92, 0.76, 0x1a1a1a, 5, 2)
    rect(art, 0.38, 0.3, 0.62, 0.7, 0xc8201c)
    img = decal_image(key + '_label', art)
    decal_uv_fn(tb, lambda p, n: (0.5 + math.atan2(p[2], p[1]) / (2 * 1.2), (p[0] + 0.07) / 0.11) if (-0.07 < p[0] < 0.04 and abs(math.atan2(p[2], p[1])) < 1.2) else None)
    shade(tb)
    paint(tb, lambda g, n: mixc(lit(tint(paper, g, 300, 0.12, 1), n, 0.72, 0.4), 0x6a1410, smooth(0.6, 0.85, nz(g, 200, 2)) * 0.3), edge=0xe86a5a)
    give(tb, M_('fl_paper', 'paper', img, grain=(700, 0.08), wear=(0.52, 0.6, 0.4)))
    cp = turned('cap', [(0.0, 0.095), (0.0162, 0.095), (0.0166, 0.098)] + [(0.0166 - 0.0006 * (k % 2), x) for k, x in enumerate(np.linspace(0.1, 0.122, 12))] + [(0.0162, 0.125), (0.013, 0.128), (0.0, 0.128)], 28)
    shade(cp)
    paint(cp, lambda g, n: np.where((g[:, 0] > 0.126)[:, None], C(0x3a3430, len(g)), lit(tint(0x2a2a2c, g, 300, 0.1, 3), n, 0.65, 0.5)), edge=0x6a6a6e)
    give(cp, M_PLASTIC)
    pl = turned('plug', [(0.0, -0.156), (0.012, -0.156), (0.0142, -0.152), (0.0142, -0.149), (0.0, -0.149)], 20)
    sp = rod('spike', np.linspace(-0.2, -0.155, 8), lambda x: 0.0018 * (1 - 0.8 * smooth(-0.185, -0.2, x)), 8)
    end = join([pl, sp], 'end')
    shade(end)
    paint(end, lambda g, n: np.where((g[:, 0] < -0.155)[:, None], rust(steelc(g, n, 0x6a6e72, 0xa8acb0, 4), g, 0.4, 5), woodc(g, n, 'pine', 6)), edge=0xb0b4b8)
    give(end, M_STEEL)
    finish_item([tb, cp, end], key, 384, 128)


def build_baseball(key):
    setup(globals())
    R = 0.0368
    b = quadsphere('ball', 18)
    g = get_co(b)
    set_co(b, g * R)
    recalc(b)
    displace(b, lambda g, n: 0.0002 * nz(g, 300, 1))
    shade(b)
    a_, b_ = 0.7, 0.3
    t = np.linspace(0, 2 * math.pi, 720, endpoint=False)
    cur = np.stack([a_ * np.cos(t) + b_ * np.cos(3 * t), 2 * math.sqrt(a_ * b_) * np.sin(2 * t), a_ * np.sin(t) - b_ * np.sin(3 * t)], 1)
    def c(g, n):
        u = g / R
        d2 = ((u[:, None, :] - cur[None, :, :]) ** 2).sum(2)
        i = d2.argmin(1); d = np.sqrt(d2[np.arange(len(u)), i])
        cc = lit(hexmix(0xe8e2d4, 0xf4f0e6, smooth(-0.5, 0.5, nz(g, 200, 2))), n, 0.8, 0.25)
        cc = mixc(cc, 0x8a8478, smooth(0.5, 0.8, nz(g, 120, 3)) * 0.35)
        cc = mixc(cc, 0xb8b0a0, (d < 0.035) * 0.6)
        st = (d > 0.045) & (d < 0.12) & (np.sin(t[i] * 108) > -0.1)
        return np.where(st[:, None], C(0xc01e18, len(g)), cc)
    paint(b, c, edge=0xffffff)
    give(b, M_('bb_leather', 'leather', None, grain=(900, 0.08), wear=(0.52, 0.6, 0.2)))
    xform(b, T(0, R, 0))
    finish_item([b], key, 384, 128)


def build_slingshot(key):
    setup(globals())
    verts = [(-0.1, 0, 0), (-0.06, 0, 0.002), (-0.02, 0, 0.0), (0.0, 0, 0.0), (0.03, 0, 0.022), (0.06, 0, 0.038), (0.08, 0, 0.04), (0.03, 0, -0.022), (0.06, 0, -0.036), (0.081, 0, -0.042)]
    edges = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (3, 7), (7, 8), (8, 9)]
    radii = [0.0115, 0.0118, 0.0115, 0.012, 0.0095, 0.0088, 0.0082, 0.0095, 0.0088, 0.0082]
    fk = skin_tree('fork', verts, edges, radii, sub=1)
    displace(fk, lambda g, n: 0.0005 * nz(g, 200, 1))
    shade(fk)
    def c(g, n):
        cc = woodc(g * [1, 1, 3], n, 'hickory', 2, 150)
        bark = smooth(0.1, 0.4, nz(g, 90, 3)) * (g[:, 0] > -0.02)
        cc = mixc(cc, 0x4a3424, bark * 0.8)
        return grime(cc, g, -0.1, -0.04, 0.45, 4)
    paint(fk, c, edge=0xd8b07a)
    give(fk, M_HWOOD)
    wraps = []
    for s, tip in ((1, (0.075, 0.04)), (-1, (0.076, -0.041))):
        w = rod('wrap%d' % s, np.linspace(-0.006, 0.006, 6), lambda x: 0.0098, 12)
        a = math.atan2(tip[1] - s * 0.036, tip[0] - 0.058)
        xform(w, M(T(tip[0] - 0.006, 0, tip[1] - s * 0.002), RY(-a)))
        wraps.append(w)
    wr = join(wraps, 'wraps')
    shade(wr)
    paint(wr, lambda g, n: lit(hexmix(0xc8b078, 0xe0c890, smooth(-0.3, 0.3, np.sin(g[:, 0] * 2500 + g[:, 2] * 2500))), n, 0.72, 0.4), edge=0xe8dcb0)
    give(wr, M_('ss_cord', 'cloth', None, grain=(900, 0.1), wear=None))
    bands = []
    for s, tip in ((1, (0.072, 0.04)), (-1, (0.073, -0.041))):
        pts = [(tip[0], 0.011, tip[1]), (0.04, 0.016, s * 0.03), (0.0, 0.018, s * 0.018), (-0.035, 0.016, s * 0.012)]
        bands.append(sweep('band%d' % s, pts, lambda t: ellipse(0.0042, 0.0007, 8, sq=5), n=18))
    bd = join(bands, 'bands')
    shade(bd)
    paint(bd, lambda g, n: lit(tint(0xc8862a, g, 300, 0.12, 5), n, 0.7, 0.45), edge=0xe8b060)
    give(bd, M_RUBBER)
    rows = []
    for i in range(10):
        u = i / 9 * 2 - 1
        row = []
        for j in range(8):
            v = j / 7 * 2 - 1
            row.append((-0.05 + u * 0.016, 0.018 + 0.004 * (1 - v * v) - 0.002 * u * u, v * 0.013 * (1 - 0.25 * u * u)))
        rows.append(row)
    pc = grid_mesh('pouch', rows)
    solidify(pc, 0.0015)
    recalc(pc)
    shade(pc)
    paint(pc, lambda g, n: lit(tint(0x6a4428, g, 300, 0.15, 6), n, 0.72, 0.4), edge=0xa87850)
    give(pc, M_('ss_pouch', 'leather', None, grain=(800, 0.1), wear=None))
    for o in (fk, wr): xform(o, T(0, 0.012, 0))
    finish_item([fk, wr, bd, pc], key, 384, 128)


def build_sling(key, silk=0xe6dcc0):
    setup(globals())
    rows = []
    for i in range(12):
        u = i / 11 * 2 - 1
        row = []
        for j in range(10):
            v = j / 9 * 2 - 1
            w = 0.022 * (1 - 0.35 * u * u)
            row.append((u * 0.042, 0.007 * (1 - v * v) * (1 - u * u) + 0.001, v * w * 1.2))
        rows.append(row)
    pc = grid_mesh('pouch', rows)
    solidify(pc, 0.002)
    recalc(pc)
    shade(pc)
    paint(pc, lambda g, n: mixc(lit(tint(0x5a3a22, g, 300, 0.15, 1), n, 0.72, 0.4), 0x2a1a10, smooth(0.5, 0.8, nz(g, 120, 2)) * 0.35), edge=0x9a6a40)
    give(pc, M_('sl_pouch', 'leather', None, grain=(800, 0.1), wear=None))
    cords = []
    A = [(0.034, 0.002, 0.0), (0.07, 0.0018, 0.02), (0.12, 0.0018, 0.06), (0.17, 0.0018, 0.05), (0.2, 0.0018, 0.0), (0.18, 0.0018, -0.05), (0.13, 0.0018, -0.07)]
    B = [(-0.034, 0.002, 0.0), (-0.07, 0.0018, -0.015), (-0.12, 0.0018, -0.04), (-0.17, 0.0018, -0.02), (-0.2, 0.0018, 0.02), (-0.225, 0.0018, 0.03)]
    cords.append(sweep('cordA', A, lambda t: ellipse(0.003, 0.003, 8), n=70))
    cords.append(sweep('cordB', B, lambda t: ellipse(0.003, 0.003, 8), n=60))
    lp = loop_ring('floop', -0.245, 0.034, 0.02, 0.014, 0.003, 0.003, n=28, m=8, y=0.003)
    cords.append(lp)
    cd = join(cords, 'cords')
    shade(cd)
    def cc(g, n):
        s = np.sin(g[:, 0] * 1400 + g[:, 2] * 1400 + g[:, 1] * 3000) + np.sin(g[:, 0] * 1400 - g[:, 2] * 1400 - g[:, 1] * 3000)
        c = lit(hexmix(silk, 0xb8ae90, smooth(-0.6, 0.6, -s)), n, 0.78, 0.3)
        return mixc(c, 0x8a7a5a, smooth(0.55, 0.8, nz(g, 100, 3)) * 0.35)
    paint(cd, cc, edge=0xfff8e8)
    give(cd, M_('sl_silk', 'cloth', None, grain=(900, 0.1), wear=None))
    finish_item([pc, cd], key, 384, 128)
