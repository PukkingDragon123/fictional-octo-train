"""Packets, boxes and bags (items crackers, cereal, tea_bags, pasta, pizza_frozen, rice, candy_bar, cookies,
coffee_beans, sugar, jerky, gum), as they are left: folded printed card with its flaps, glued seams, bulging sides
and a knocked corner, every face printed (front art, nutrition panel and barcode behind); plastic and foil bags
puffed with their contents, crimped seals, gussets, a zip and a tear notch; the coffee and sugar bags with their
tops rolled down; a sleeve of biscuits with twisted ends; a stick pack of gum with two sticks drawn."""
from fam_tins import *
from ikit import _sring


# ---------------------------------------------------------------------------------------------------- printed card
class Atlas:
    """one image for a box's faces: front, side (both), back, top, sized to the faces"""
    def __init__(self, hx, hz, h, field=0xffffff, ppm=None):
        Wm, Hm = 4 * hx + 2 * hz, h + 2 * hz
        ppm = ppm or min(2000.0, 760.0 / max(Wm, Hm))
        px = lambda m: max(8, int(round(m * ppm)))
        fw, sw, fh, th = px(2 * hx), px(2 * hz), px(h), px(2 * hz)
        self.hx, self.hz, self.h = hx, hz, h
        self.W, self.H = 2 * fw + sw, fh + th
        self.reg = {'front': (0, 0, fw, fh), 'side': (fw, 0, sw, fh), 'back': (fw + sw, 0, fw, fh), 'top': (0, fh, fw, th)}
        self.im = canvas(self.H, self.W, field)

    def face(self, nm, col):
        x, y, w, h = self.reg[nm]
        return canvas(h, w, col)

    def put(self, nm, sub):
        x, y, w, h = self.reg[nm]
        self.im[y:y + h, x:x + w] = sub

    def uv(self, y0=0.0):
        hx, hz, h, W, H, R = self.hx, self.hz, self.h, self.W, self.H, self.reg
        def at(nm, u, v):
            x, y, w, hh = R[nm]
            return ((x + np.clip(u, 0, 1) * w) / W, (y + np.clip(v, 0, 1) * hh) / H)
        def f(p, n):
            yy = p[1] - y0
            if n[2] > 0.6: return at('front', (p[0] + hx) / (2 * hx), (h - yy) / h)
            if n[2] < -0.6: return at('back', (hx - p[0]) / (2 * hx), (h - yy) / h)
            if n[0] > 0.6: return at('side', (hz - p[2]) / (2 * hz), (h - yy) / h)
            if n[0] < -0.6: return at('side', (p[2] + hz) / (2 * hz), (h - yy) / h)
            if n[1] > 0.6: return at('top', (p[0] + hx) / (2 * hx), (p[2] + hz) / (2 * hz))
            return None
        return f


def info_panel(f, ink, back, seed):
    rect(f, 0.08, 0.1, 0.92, 0.62, back)
    rect(f, 0.1, 0.13, 0.9, 0.19, ink)
    print_rows(f, 0.12, 0.23, 0.88, 0.58, ink, 8, seed, 0.55)
    barcode(f, 0.5, 0.7, 0.4, 0.2, seed + 1)


def card_box(key, hx, hz, h, atlas, dents=(), bulge=0.0012, flap=True, seed=0, r=0.0016):
    ob = slab('box', hx, hz, h, r=r, sq=12.0, n=72, step=0.008, caps=(0.5, 0.85, 0.96), br=3)
    g = get_co(ob)
    ux, uz, uy = g[:, 0] / hx, g[:, 2] / hz, g[:, 1] / h
    side = (1 - uy ** 2 * 0 - (2 * uy - 1) ** 4)
    g[:, 2] += np.sign(g[:, 2]) * bulge * side * (1 - ux ** 4) * (np.abs(uz) > 0.9)
    g[:, 0] += np.sign(g[:, 0]) * bulge * 0.5 * side * (1 - uz ** 4) * (np.abs(ux) > 0.9)
    for (cx, cy, cz, dep, rad) in dents:
        d = np.sqrt((g[:, 0] - cx) ** 2 + (g[:, 1] - cy) ** 2 + (g[:, 2] - cz) ** 2)
        k = dep * smooth(rad, 0.0, d)
        g -= np.stack([np.sign(cx) * k * 0.7, np.sign(cy - h / 2) * k * 0.7, np.sign(cz) * k * 0.7], 1)
    set_co(ob, g)
    ob.data.update()
    shade(ob, sharp=math.radians(55))
    decal_uv_fn(ob, atlas.uv())
    def col(g, n):
        c = lit(C(0xf6f2ea, len(g)), n, 0.8, 0.28)
        if flap:
            top = (n[:, 1] > 0.6)
            c = mixc(c, 0x3a3228, top * (np.abs(g[:, 2]) < 0.0007) * 0.7)
            c = mixc(c, 0x3a3228, top * (np.abs(np.abs(g[:, 0]) - (hx - 0.004)) < 0.0005) * 0.4)
        return c
    paint(ob, col, edge=0xfffaf0)
    give(ob, M_(key + '_card', 'paper', decal_image(key + '_print', atlas.im), grain=(700, 0.07), wear=(0.5, 0.6, 0.45)))
    return ob


def build_crackers(key):
    setup(globals())
    hx, hz, h = 0.0575, 0.0375, 0.2
    A = Atlas(hx, hz, h, 0xc23a2a)
    f = A.face('front', 0xc23a2a)
    rect(f, 0, 0.0, 1, 0.05, 0x8a1e16); rect(f, 0, 0.95, 1, 1, 0x8a1e16)
    ell(f, 0.5, 0.2, 0.42, 0.1, 0xf4e6c0)
    print_rows(f, 0.24, 0.16, 0.76, 0.24, 0xc23a2a, 1, 1, 0.85)
    for i, (cx, cy, rt) in enumerate(((0.38, 0.55, 0.2), (0.6, 0.6, -0.15), (0.48, 0.72, 0.05))):
        c, s = math.cos(rt), math.sin(rt)
        sq = lambda x, y, k: (cx + (x * c - y * s) * k / (f.shape[1] / f.shape[0]), cy + (x * s + y * c) * k)
        poly2d(f, [sq(-1, -1, 0.11), sq(1, -1, 0.11), sq(1, 1, 0.11), sq(-1, 1, 0.11)], 0x9a6a2a)
        poly2d(f, [sq(-1, -1, 0.1), sq(1, -1, 0.1), sq(1, 1, 0.1), sq(-1, 1, 0.1)], 0xe0b060)
        for a in (-0.5, 0, 0.5):
            for b in (-0.5, 0, 0.5):
                ell(f, *sq(a, b, 0.1), 0.008, 0.008, 0x9a6a2a)
    poly2d(f, [(0.12, 0.92), (0.16, 0.6), (0.18, 0.6), (0.16, 0.92)], 0xe8c860)
    for k in range(5): ell(f, 0.16 + 0.012 * (k % 2) - 0.006, 0.62 + k * 0.04, 0.025, 0.014, 0xe8c860, 0.5 * (1 - 2 * (k % 2)))
    grunge(f, 0.06, 2); A.put('front', f)
    s_ = A.face('side', 0xc23a2a); info_panel(s_, 0x1a1a1a, 0xf4ece0, 3); A.put('side', s_)
    b = A.face('back', 0xc23a2a); rect(b, 0.1, 0.1, 0.9, 0.5, 0xf4e6c0); print_rows(b, 0.15, 0.15, 0.85, 0.45, 0x8a1e16, 6, 4); A.put('back', b)
    t = A.face('top', 0xc23a2a); print_rows(t, 0.2, 0.3, 0.8, 0.7, 0xf4e6c0, 2, 5, 0.8); A.put('top', t)
    bx = card_box(key, hx, hz, h, A, dents=((hx, h, hz, 0.004, 0.014),), seed=1)
    finish_item([bx], key, 384, 160)


def build_cereal(key):
    setup(globals())
    hx, hz, h = 0.095, 0.0325, 0.28
    A = Atlas(hx, hz, h, 0xe8c230)
    f = A.face('front', 0xe8c230)
    shape(f, lambda u, v: (np.abs(np.arctan2(v - 0.62, u - 0.5) * 8 % (2 * math.pi) - math.pi) < 0.6).astype(float) * 0.35, 0xfff0a0)
    rect(f, 0.06, 0.06, 0.94, 0.24, 0xc8301e)
    print_rows(f, 0.12, 0.1, 0.88, 0.2, 0xfff4d8, 1, 6, 0.9)
    ell(f, 0.5, 0.74, 0.62, 0.17, 0x2a5aa8)
    ell(f, 0.5, 0.7, 0.6, 0.12, 0xf6f6f2)
    rng = np.random.default_rng(7)
    for i in range(46):
        x = 0.5 + rng.uniform(-0.3, 0.3); y = 0.62 + rng.uniform(-0.07, 0.07) - 0.04 * (1 - ((x - 0.5) / 0.3) ** 2)
        ell(f, x, y, rng.uniform(0.035, 0.05), rng.uniform(0.02, 0.03), 0xb06a1c, rng.uniform(0, 3))
        ell(f, x - 0.004, y - 0.004, 0.025, 0.014, 0xe8a03a, rng.uniform(0, 3))
    poly2d(f, [(0.72, 0.5), (0.9, 0.36), (0.93, 0.39), (0.76, 0.54)], 0xc8ccd0)
    ell(f, 0.69, 0.53, 0.07, 0.035, 0xc8ccd0, -0.7)
    ell(f, 0.2, 0.4, 0.08, 0.08, 0xc8301e); ell(f, 0.2, 0.4, 0.065, 0.065, 0xfff4d8)
    print_rows(f, 0.15, 0.38, 0.25, 0.42, 0xc8301e, 1, 8, 0.8)
    grunge(f, 0.05, 9); A.put('front', f)
    s_ = A.face('side', 0xe8c230); info_panel(s_, 0x1a1a1a, 0xfffaf0, 10); A.put('side', s_)
    b = A.face('back', 0x2a5aa8)
    for k in range(3):
        rect(b, 0.1, 0.1 + k * 0.27, 0.9, 0.32 + k * 0.27, 0xf6f0d0)
        print_rows(b, 0.15, 0.13 + k * 0.27, 0.85, 0.29 + k * 0.27, 0x2a5aa8, 3, 11 + k)
    A.put('back', b)
    t = A.face('top', 0xe8c230); print_rows(t, 0.15, 0.3, 0.85, 0.7, 0xc8301e, 2, 14, 0.8); A.put('top', t)
    bx = card_box(key, hx, hz, h, A, dents=((-hx, h, hz, 0.005, 0.02), (hx, 0.06, hz, 0.003, 0.02)), bulge=0.002, seed=2)
    finish_item([bx], key, 384, 160)


def build_tea_bags(key):
    setup(globals())
    hx, hz, h = 0.06, 0.0325, 0.07
    A = Atlas(hx, hz, h, 0x3e7a44)
    f = A.face('front', 0x3e7a44)
    rect(f, 0, 0.82, 1, 0.9, 0xd8b048)
    ell(f, 0.6, 0.58, 0.3, 0.07, 0xf6f2ea)
    poly2d(f, [(0.44, 0.38), (0.76, 0.38), (0.72, 0.6), (0.48, 0.6)], 0xf6f2ea)
    ell(f, 0.6, 0.38, 0.28, 0.05, 0x8a4a1c)
    shape(f, lambda u, v: ((np.abs((u - 0.78) * 1.8 - 0.06 * np.sin(v * 20)) < 0.03) & (v > 0.4) & (v < 0.52)).astype(float), 0xf6f2ea)
    ell(f, 0.2, 0.5, 0.12, 0.22, 0x6aa84a, 0.6); ell(f, 0.27, 0.66, 0.1, 0.2, 0x8ac85a, -0.4)
    print_rows(f, 0.08, 0.1, 0.92, 0.26, 0xf6f2ea, 1, 15, 0.9)
    grunge(f, 0.05, 16); A.put('front', f)
    s_ = A.face('side', 0x3e7a44); info_panel(s_, 0x1a1a1a, 0xf6f2ea, 17); A.put('side', s_)
    b = A.face('back', 0x3e7a44); rect(b, 0.08, 0.15, 0.92, 0.8, 0xf6f2ea); print_rows(b, 0.12, 0.2, 0.88, 0.75, 0x2a4a2a, 6, 18); A.put('back', b)
    t = A.face('top', 0x3e7a44)
    shape(t, lambda u, v: ((np.abs(u - 0.5) < 0.18) & (np.abs(v - 0.5) < 0.08)).astype(float), 0x2a5a30)
    print_rows(t, 0.1, 0.15, 0.9, 0.3, 0xd8b048, 1, 19, 0.8); A.put('top', t)
    bx = card_box(key, hx, hz, h, A, bulge=0.0008, seed=3)
    finish_item([bx], key, 384, 160)


def build_pasta(key):
    """a long box lying down, the cellophane window on its top showing the spaghetti"""
    setup(globals())
    hx, hz, h = 0.135, 0.0375, 0.03
    A = Atlas(hx, hz, h, 0x2a4f9a)
    t = A.face('top', 0x2a4f9a)
    rect(t, 0.36, 0.22, 0.95, 0.78, 0xd8dce4)
    shape(t, lambda u, v: ((u > 0.37) & (u < 0.94) & (v > 0.24) & (v < 0.76)).astype(float), 0xf0d478)
    shape(t, lambda u, v: ((u > 0.37) & (u < 0.94) & (v > 0.24) & (v < 0.76) & (np.abs(((v * 61 + u * 0.8) % 1.0) - 0.5) < 0.18)).astype(float), 0xc89a30)
    shape(t, lambda u, v: ((u > 0.37) & (u < 0.94) & (np.abs(v - 0.3) < 0.025)).astype(float) * 0.5, 0xffffff)
    rect(t, 0.04, 0.2, 0.32, 0.8, 0xf4f0e6)
    ell(t, 0.18, 0.45, 0.17, 0.17, 0xc8301e)
    print_rows(t, 0.07, 0.65, 0.29, 0.75, 0x2a4f9a, 1, 20, 0.85)
    rect(t, 0, 0, 1, 0.06, 0xd8b048); rect(t, 0, 0.94, 1, 1, 0xd8b048)
    grunge(t, 0.05, 21); A.put('top', t)
    for nm in ('front', 'back'):
        f = A.face(nm, 0x2a4f9a); print_rows(f, 0.05, 0.25, 0.6, 0.75, 0xf4f0e6, 1, 22, 0.8); barcode(f, 0.75, 0.15, 0.18, 0.7, 23); A.put(nm, f)
    s_ = A.face('side', 0x2a4f9a); print_rows(s_, 0.1, 0.3, 0.9, 0.7, 0xd8b048, 2, 24); A.put('side', s_)
    bx = card_box(key, hx, hz, h, A, dents=((hx, h, -hz, 0.003, 0.012),), bulge=0.0006, flap=False, seed=4)
    finish_item([bx], key, 384, 160)


def build_pizza_frozen(key):
    setup(globals())
    hx, hz, h = 0.14, 0.14, 0.035
    A = Atlas(hx, hz, h, 0xc8302a)
    t = A.face('top', 0xc8302a)
    rect(t, 0, 0.8, 1, 0.94, 0x1a1a1a)
    print_rows(t, 0.08, 0.83, 0.6, 0.91, 0xf4e0b0, 1, 25, 0.85)
    ell(t, 0.5, 0.44, 0.4, 0.4, 0xc88a3a)
    ell(t, 0.5, 0.44, 0.35, 0.35, 0xc83a1e)
    rng = np.random.default_rng(26)
    for i in range(40):
        a = rng.uniform(0, 6.28); rr = rng.uniform(0, 0.3)
        ell(t, 0.5 + rr * math.cos(a), 0.44 + rr * math.sin(a), rng.uniform(0.03, 0.06), rng.uniform(0.02, 0.04), 0xf4d880, rng.uniform(0, 3))
    for i in range(11):
        a = i * 2.4; rr = 0.08 + 0.2 * ((i * 0.37) % 1.0)
        ell(t, 0.5 + rr * math.cos(a), 0.44 + rr * math.sin(a), 0.045, 0.045, 0x8a1a12)
        ell(t, 0.5 + rr * math.cos(a) - 0.01, 0.44 + rr * math.sin(a) - 0.01, 0.015, 0.012, 0xc04030)
    for i in range(7):
        a = i * 0.9 + 0.3; rr = 0.15 + 0.1 * (i % 2)
        ell(t, 0.5 + rr * math.cos(a), 0.44 + rr * math.sin(a), 0.03, 0.015, 0x3a7a2a, a)
    ell(t, 0.15, 0.13, 0.09, 0.09, 0xf4d020); print_rows(t, 0.11, 0.11, 0.19, 0.15, 0xc8302a, 1, 27, 0.8)
    grunge(t, 0.04, 28); A.put('top', t)
    for nm in ('front', 'back', 'side'):
        f = A.face(nm, 0xc8302a); rect(f, 0, 0.0, 1, 0.3, 0x1a1a1a); print_rows(f, 0.05, 0.4, 0.7, 0.8, 0xf4e0b0, 1, 29 + len(nm), 0.8)
        if nm == 'back': barcode(f, 0.8, 0.2, 0.15, 0.7, 31)
        A.put(nm, f)
    bx = card_box(key, hx, hz, h, A, dents=((-hx, h, hz, 0.004, 0.02),), bulge=0.0005, flap=False, seed=5, r=0.0012)
    finish_item([bx], key, 384, 192)


# ---------------------------------------------------------------------------------------------------- bags and pouches
def pouch(name, w, d, h, seal=0.018, sq=4.0, n=56, bulge=0.05, nv=18, pinch=0.0007, gus=0.6):
    """a stand-up pouch: a gusseted base, sides bellied by the contents, flattened shut into the top seal"""
    ys = list(np.linspace(0.0, h, nv))
    rows = []
    hs = h - seal
    for y in ys:
        t = y / h
        k = min(1.0, y / max(hs, 1e-6))
        hx = w / 2 * (1 + bulge * math.sin(math.pi * min(t / 0.9, 1.0)))
        hz = d / 2 * (math.sin(math.pi * 0.5 * min(1.0, (1 - k) * 1.6 + 0.0)) if y < hs else 0.0)
        hz = max(hz, pinch)
        if y < 0.006: hz *= gus + (1 - gus) * y / 0.006
        ring = _sring(hx, hz, sq if y < hs else 30.0, n)
        rows.append([(px, y, pz) for px, pz in ring])
    ob = grid_mesh(name, rows, close_u=True, cap=True)
    outward(ob)
    return ob


def crimp(ob, y0, pitch=0.0024, amp=0.00035):
    displace(ob, lambda g, n: amp * np.sign(np.sin(g[:, 0] * 2 * math.pi / pitch)) * (g[:, 1] > y0) * smooth(0.2, 0.6, np.abs(n[:, 2])))


def fold_top(ob, y_f, ang, zdir=1):
    """roll the top of a bag over: everything above y_f rotated about the fold line toward +z (zdir)"""
    g = get_co(ob)
    m = g[:, 1] > y_f
    dy = g[m, 1] - y_f; dz = g[m, 2]
    c, s = math.cos(ang), math.sin(ang)
    g[m, 1] = y_f + dy * c - dz * s * zdir
    g[m, 2] = dz * c + dy * s * zdir
    set_co(ob, g)
    ob.data.update()


def front_uv(w, y0, y1, side=1, lim=0.3):
    def f(p, n):
        if n[2] * side < lim or not (y0 <= p[1] <= y1) or abs(p[0]) > w / 2: return None
        u = (p[0] + w / 2) / w
        return (u if side > 0 else 1 - u, 1 - (p[1] - y0) / (y1 - y0))
    return f


def two_side_uv(w, y0, y1, split=0.5):
    """front art on the left half of the image, the back on the right"""
    def f(p, n):
        if abs(n[2]) < 0.3 or not (y0 <= p[1] <= y1) or abs(p[0]) > w / 2 + 0.003: return None
        u = np.clip((p[0] + w / 2) / w, 0, 1)
        return ((u * split) if n[2] > 0 else (split + (1 - u) * (1 - split)), 1 - (p[1] - y0) / (y1 - y0))
    return f


def build_coffee_beans(key):
    setup(globals())
    w, d, h = 0.1, 0.06, 0.2
    bag = pouch('bag', w, d, h, seal=0.03, sq=5.0, bulge=0.04)
    fold_top(bag, 0.168, 2.7, 1)
    displace(bag, lambda g, n: 0.0006 * nz(g, 120, 1, 2) + 0.0003 * nz(g * [1, 3, 1], 500, 2))
    shade(bag, sharp=math.radians(70))
    art = canvas(320, 400, 0xa8804e)
    rect(art, 0.0, 0.2, 0.5, 0.75, 0x2a1a12)
    ell(art, 0.25, 0.42, 0.12, 0.1, 0x6a3a1a, 0.4); ell(art, 0.25, 0.42, 0.11, 0.085, 0x8a5228, 0.4)
    shape(art, lambda u, v: (np.abs((u - 0.25) * 1.25 - (v - 0.42) * 0.5 + 0.02 * np.sin(v * 40)) < 0.008).astype(float) * ((v - 0.42) ** 2 + ((u - 0.25) * 1.25) ** 2 < 0.008), 0x2a1a12)
    print_rows(art, 0.06, 0.6, 0.44, 0.7, 0xe8d0a0, 1, 41, 0.85)
    print_rows(art, 0.08, 0.06, 0.42, 0.14, 0x2a1a12, 1, 42, 0.8)
    rect(art, 0.55, 0.15, 0.95, 0.7, 0xe8d8b8); print_rows(art, 0.58, 0.2, 0.92, 0.5, 0x2a1a12, 6, 43, 0.55); barcode(art, 0.7, 0.55, 0.2, 0.12, 44)
    grunge(art, 0.12, 45)
    decal_uv_fn(bag, two_side_uv(w * 1.08, 0.004, 0.17))
    def bc(g, n):
        c = lit(tint(0xb08a5a, g, 300, 0.1, 3), n, 0.78, 0.32)
        return mixc(c, 0x6a4a2a, smooth(0.5, 0.8, nz(g * [1, 4, 1], 300, 4)) * 0.25)
    paint(bag, bc, edge=0xe0c090)
    give(bag, M_(key + '_kraft', 'paper', decal_image(key + '_print', art), grain=(500, 0.12), wear=(0.5, 0.6, 0.4)))
    tie = cable('tie', [(-w / 2 - 0.006, 0.168, 0.0012), (0.0, 0.1685, 0.0018), (w / 2 + 0.006, 0.168, 0.0012)], 0.0016, nsec=6)
    tie2 = [cable('tie_end%d' % s, [(s * (w / 2 + 0.006), 0.168, 0.0012), (s * (w / 2 + 0.008), 0.158, 0.004), (s * (w / 2 + 0.006), 0.148, 0.006)], 0.0015, nsec=6) for s in (-1, 1)]
    t = join([tie] + tie2, 'tie')
    shade(t)
    paint(t, lambda g, n: steelc(g, n, 0xa8aeb4, 0xd8dee2, 6), edge=0xffffff)
    give(t, M_STEEL)
    valve = lathe('valve', [(0.0, 0.0024), (0.004, 0.0022), (0.007, 0.0012), (0.0075, 0.0), (0.0, 0.0)], 20, m=M(T(-0.026, 0.13, d / 2 * 0.95), RX(math.pi / 2)))
    shade(valve)
    paint(valve, lambda g, n: lit(C(0x2a2622, len(g)), n, 0.7, 0.4), edge=0x8a8680)
    give(valve, M_PLASTIC)
    finish_item([bag, t, valve], key, 384, 160)


def build_sugar(key):
    setup(globals())
    w, d, h = 0.1, 0.07, 0.19
    bag = pouch('bag', w, d, h, seal=0.03, sq=7.0, bulge=0.02, gus=0.85)
    fold_top(bag, 0.16, 3.0, -1)
    displace(bag, lambda g, n: 0.0005 * nz(g, 90, 3, 2) + 0.00025 * nz(g * [1, 5, 1], 600, 4))
    shade(bag, sharp=math.radians(70))
    art = canvas(320, 400, 0xf6f4ee)
    for (u0, u1) in ((0.0, 0.5), (0.5, 1.0)):
        rect(art, u0, 0.62, u1, 0.8, 0x2a5aa8)
        rect(art, u0, 0.82, u1, 0.85, 0xc8301e)
    ell(art, 0.25, 0.36, 0.2, 0.16, 0x2a5aa8); ell(art, 0.25, 0.36, 0.17, 0.13, 0xf6f4ee)
    for k in range(9):
        x = 0.25 + ((k * 0.37) % 1.0 - 0.5) * 0.14; y = 0.36 + ((k * 0.61) % 1.0 - 0.5) * 0.12
        poly2d(art, [(x - 0.015, y - 0.02), (x + 0.015, y - 0.02), (x + 0.015, y + 0.02), (x - 0.015, y + 0.02)], 0xd8dce8)
    print_rows(art, 0.06, 0.66, 0.44, 0.76, 0xf6f4ee, 1, 51, 0.85)
    print_rows(art, 0.58, 0.15, 0.92, 0.55, 0x2a5aa8, 7, 52, 0.55); barcode(art, 0.7, 0.66, 0.2, 0.12, 53)
    grunge(art, 0.06, 54)
    decal_uv_fn(bag, two_side_uv(w * 1.04, 0.004, 0.16))
    paint(bag, lambda g, n: lit(tint(0xf4f2ec, g, 300, 0.05, 5), n, 0.8, 0.3), edge=0xffffff)
    give(bag, M_(key + '_paper', 'paper', decal_image(key + '_print', art), grain=(600, 0.08), wear=(0.5, 0.6, 0.3)))
    finish_item([bag], key, 384, 160)


def build_jerky(key):
    setup(globals())
    w, d, h = 0.12, 0.034, 0.17
    bag = pouch('bag', w, d, h, seal=0.02, sq=6.0, bulge=0.03, gus=0.5)
    crimp(bag, h - 0.012)
    displace(bag, lambda g, n: 0.0007 * nz(g, 160, 6, 2) * (g[:, 1] < h - 0.02))
    shade(bag, sharp=math.radians(70))
    art = canvas(320, 480, 0x2a2422)
    for u0 in (0.0, 0.5):
        rect(art, u0, 0.06, u0 + 0.5, 0.1, 0xc8301e)
    rect(art, 0.08, 0.14, 0.42, 0.3, 0xc8301e)
    print_rows(art, 0.11, 0.17, 0.39, 0.27, 0xf4e8d0, 1, 61, 0.85)
    ell(art, 0.25, 0.58, 0.19, 0.2, 0x6a5a50)
    ell(art, 0.25, 0.58, 0.17, 0.18, 0xd8dcd8)
    rng = np.random.default_rng(62)
    for i in range(6):
        x = 0.25 + rng.uniform(-0.08, 0.08); y = 0.58 + rng.uniform(-0.1, 0.1)
        ell(art, x, y, 0.14, 0.035, 0x5a2414, rng.uniform(-0.5, 0.5))
        ell(art, x - 0.01, y - 0.008, 0.09, 0.012, 0x8a3a20, rng.uniform(-0.5, 0.5))
    print_rows(art, 0.1, 0.84, 0.4, 0.9, 0xd8b048, 1, 63, 0.8)
    rect(art, 0.56, 0.15, 0.94, 0.7, 0xece4d8); print_rows(art, 0.59, 0.2, 0.91, 0.55, 0x1a1a1a, 7, 64, 0.55); barcode(art, 0.72, 0.6, 0.18, 0.08, 65)
    grunge(art, 0.08, 66)
    decal_uv_fn(bag, two_side_uv(w * 1.06, 0.004, h - 0.022))
    def jc(g, n):
        c = lit(tint(0x2e2826, g, 300, 0.06, 7), n, 0.7, 0.5)
        zipl = (np.abs(g[:, 1] - (h - 0.03)) < 0.0018) & (np.abs(n[:, 2]) > 0.3)
        return mixc(c, 0x5a5250, zipl * 0.8)
    paint(bag, jc, edge=0x8a827e)
    give(bag, M_(key + '_foil', 'plastic', decal_image(key + '_print', art), grain=(800, 0.05), wear=(0.5, 0.6, 0.3)))
    # the zip: a raised track across both faces
    zp = [cable('zip%d' % s, [(-w / 2 * 0.98, h - 0.03, s * 0.0016), (0.0, h - 0.03, s * 0.0018), (w / 2 * 0.98, h - 0.03, s * 0.0016)], 0.0011, nsec=6) for s in (-1, 1)]
    z = join(zp, 'zip')
    shade(z)
    paint(z, lambda g, n: lit(C(0x4a4442, len(g)), n, 0.7, 0.5), edge=0x9a928e)
    give(z, M_PLASTIC)
    finish_item([bag, z], key, 384, 160)


def build_rice(key):
    """a pound of rice in a clear bag lying flat: the grains through the film, a printed band, crimped seals"""
    setup(globals())
    lx, lz, th = 0.1, 0.068, 0.024
    bag = pillow('bag', lx, lz, th, nu=44, nv=36, ex=5, ez=7, crinkle=0.0009, seed=3)
    displace(bag, lambda g, n: 0.0005 * smooth(0.3, 0.9, nz(g, 900, 4)) * (n[:, 1] > 0.3))
    shade(bag)
    art = canvas(256, 384, 0xf6f4ee)
    rect(art, 0.0, 0.3, 1.0, 0.7, 0xf6f4ee)
    rect(art, 0.0, 0.0, 1.0, 0.3, 0xe8e6de); rect(art, 0.0, 0.7, 1.0, 1.0, 0xe8e6de)
    rect(art, 0.3, 0.0, 0.7, 1.0, 0x2a7a3a)
    ell(art, 0.5, 0.42, 0.24, 0.22, 0xf4f0e0)
    rng = np.random.default_rng(71)
    for i in range(24): ell(art, 0.5 + rng.uniform(-0.05, 0.05), 0.42 + rng.uniform(-0.1, 0.1), 0.03, 0.012, 0xd8d0b8, rng.uniform(0, 3))
    rect(art, 0.3, 0.72, 0.7, 0.86, 0xd8b048)
    print_rows(art, 0.34, 0.75, 0.66, 0.84, 0x1a3a20, 1, 72, 0.85)
    print_rows(art, 0.34, 0.08, 0.66, 0.2, 0xf4f0e0, 2, 73, 0.6)
    grunge(art, 0.05, 74)
    decal_uv_fn(bag, top_uv(-lx, lx, -lz, lz, 0.3))
    def rc(g, n):
        c = hexmix(0xe8e4d8, 0xfcfaf2, smooth(0.0, 0.6, nz(g, 1400, 5)))
        c = mixc(c, 0xb8b0a0, smooth(0.5, 0.8, nz(g, 2200, 6)) * 0.5)
        c = lit(c, n, 0.78, 0.3)
        gl = smooth(0.82, 0.96, -n[:, 0] * 0.4 + n[:, 1] * 0.6 + n[:, 2] * 0.7)
        return mixc(c, 0xffffff, gl * 0.6)
    paint(bag, rc, edge=0xffffff)
    give(bag, M_(key + '_film', 'plastic', decal_image(key + '_print', art), grain=(900, 0.04), wear=(0.5, 0.6, 0.1)))
    ss = seal_strips('seals', lx, lz, th, w=0.01)
    shade(ss)
    paint(ss, lambda g, n: lit(C(0xe8e6e0, len(g)), n, 0.75, 0.4), edge=0xffffff)
    give(ss, M_PLASTIC)
    finish_item([bag, ss], key, 384, 160)


def build_candy_bar(key):
    setup(globals())
    lx, lz, th = 0.055, 0.021, 0.0075
    bar = pillow('wrap', lx, lz, th, nu=40, nv=28, ex=7, ez=6, crinkle=0.0005, seed=5)
    shade(bar)
    art = canvas(128, 384, 0x5a2a16)
    rect(art, 0, 0.0, 1, 0.12, 0xc8301e); rect(art, 0, 0.88, 1, 1, 0xc8301e)
    ell(art, 0.36, 0.5, 0.95, 0.3, 0xe8c048)
    print_rows(art, 0.24, 0.42, 0.48, 0.58, 0x5a2a16, 1, 81, 0.9)
    for k in range(3):
        rect(art, 0.6 + k * 0.08, 0.3, 0.66 + k * 0.08, 0.7, 0x3a180c)
        rect(art, 0.605 + k * 0.08, 0.32, 0.65 + k * 0.08, 0.5, 0x6a3a1e)
    grunge(art, 0.06, 82)
    decal_uv_fn(bar, top_uv(-lx, lx, -lz, lz, 0.3))
    paint(bar, lambda g, n: lit(C(0xf4f0e6, len(g)), n, 0.72, 0.42), edge=0xffffff)
    give(bar, M_(key + '_wrap', 'plastic', decal_image(key + '_print', art), grain=(900, 0.04), wear=(0.5, 0.6, 0.2)))
    ss = seal_strips('seals', lx, lz, th, w=0.009, pitch=0.0016)
    shade(ss)
    paint(ss, lambda g, n: lit(C(0x8a3a1e, len(g)), n, 0.7, 0.5), edge=0xd89060)
    give(ss, M_ALU)
    finish_item([bar, ss], key, 384, 128)


def build_cookies(key):
    """a sleeve of biscuits lying along x, the film drawn over each biscuit's edge, the ends twisted"""
    setup(globals())
    L, R = 0.088, 0.031
    xs = list(np.linspace(-L, L, 48))
    prof = [(0.004, -L - 0.016), (0.009, -L - 0.012), (0.012, -L - 0.008), (0.018, -L - 0.004), (R * 0.97, -L)]
    prof += [(R * (1 + 0.025 * math.cos((x + L) / 0.0118 * 2 * math.pi)), x) for x in xs[1:-1]]
    prof += [(R * 0.97, L), (0.018, L + 0.004), (0.012, L + 0.008), (0.009, L + 0.012), (0.004, L + 0.016)]
    sl = lathe('sleeve', [(r, x) for r, x in prof], 40)
    xform(sl, RZ(-math.pi / 2))
    g = get_co(sl)
    endz = smooth(L - 0.002, L + 0.01, np.abs(g[:, 0]))
    a = np.arctan2(g[:, 2], g[:, 1])
    k = 1 + endz * 0.35 * np.sin(a * 9 + g[:, 0] * 400)
    g[:, 1] *= k; g[:, 2] *= k
    set_co(sl, g)
    sl.data.update()
    xform(sl, T(0, R, 0))
    displace(sl, lambda g, n: 0.0004 * nz(g, 300, 8))
    shade(sl)
    art = canvas(192, 512, 0x2a4a9a)
    rect(art, 0, 0.0, 1, 0.08, 0x1a2e6a); rect(art, 0, 0.92, 1, 1, 0x1a2e6a)
    for cu in (0.3, 0.8):
        ell(art, cu, 0.5, 0.36, 0.36, 0x8a5226); ell(art, cu, 0.5, 0.32, 0.32, 0xc8863a)
        for i in range(7): ell(art, cu + 0.05 * math.cos(i * 0.9), 0.5 + 0.18 * math.sin(i * 0.9), 0.05, 0.04, 0x3a1e10)
        rect(art, cu - 0.07, 0.13, cu + 0.07, 0.22, 0xf4f0e6)
        print_rows(art, cu - 0.06, 0.15, cu + 0.06, 0.2, 0x2a4a9a, 1, 91, 0.85)
    print_rows(art, 0.5, 0.3, 0.62, 0.7, 0xd8e0f0, 5, 92, 0.5)
    grunge(art, 0.06, 93)
    def uvf(p, n):
        if abs(p[0]) > L - 0.002 or abs(n[0]) > 0.5: return None
        aa = math.atan2(p[2], p[1] - R)
        return (((aa + 0.4) / (2 * math.pi)) % 1.0, (p[0] + L) / (2 * L))
    decal_uv_fn(sl, uvf)
    def cc(g, n):
        c = lit(C(0xf4f0e6, len(g)), n, 0.72, 0.42)
        gl = smooth(0.85, 0.97, -n[:, 0] * 0.3 + n[:, 1] * 0.6 + n[:, 2] * 0.74)
        return mixc(mixc(c, 0x1a2e6a, endz * 0.7), 0xffffff, gl * 0.4)
    paint(sl, cc, edge=0xffffff)
    give(sl, M_(key + '_film', 'plastic', decal_image(key + '_print', art), grain=(900, 0.04), wear=(0.5, 0.6, 0.2)))
    finish_item([sl], key, 384, 160)


def build_gum(key):
    """a stick pack of gum lying flat, two foil sticks drawn out of the open end"""
    setup(globals())
    hx, hz, h = 0.0375, 0.011, 0.016
    A = Atlas(hx, hz, h, 0x5ab88a)
    for nm in ('front', 'back'):
        f = A.face(nm, 0x5ab88a)
        rect(f, 0, 0.0, 1, 0.18, 0xf4f4ee); rect(f, 0, 0.82, 1, 1, 0xf4f4ee)
        print_rows(f, 0.1, 0.32, 0.7, 0.68, 0xf4f4ee, 1, 101 + len(nm), 0.9)
        A.put(nm, f)
    t = A.face('top', 0x5ab88a)
    rect(t, 0, 0.0, 1, 0.15, 0x2a7a5a); rect(t, 0, 0.85, 1, 1, 0x2a7a5a)
    ell(t, 0.24, 0.5, 0.42, 0.32, 0xf4f4ee); ell(t, 0.24, 0.5, 0.36, 0.26, 0x8ad8b0)
    poly2d(t, [(0.2, 0.62), (0.26, 0.36), (0.3, 0.38), (0.24, 0.64)], 0x2a7a5a)
    print_rows(t, 0.42, 0.3, 0.92, 0.7, 0xf4f4ee, 2, 103, 0.85)
    grunge(t, 0.06, 104); A.put('top', t)
    s_ = A.face('side', 0x5ab88a); A.put('side', s_)
    bx = card_box(key, hx, hz, h, A, bulge=0.0004, flap=False, seed=6, r=0.0012)
    sticks = []
    for i, (dx, zz) in enumerate(((0.016, -0.0055), (0.007, 0.0)), 0):
        s = slab('stick%d' % i, 0.035, 0.0045, 0.0018, r=0.0006, sq=8.0, n=40, y0=0.007 - i * 0.0024, step=0.01, caps=(0.6, 0.92), br=2)
        xform(s, T(dx, 0, zz))
        sticks.append(s)
    st = join(sticks, 'sticks')
    shade(st)
    paint(st, lambda g, n: mixc(steelc(g, n, 0xb0b8c0, 0xe8eef2, 7), 0x5ab88a, (np.abs(g[:, 0] - 0.04) < 0.008) * 0.0), edge=0xffffff)
    give(st, M_ALU)
    finish_item([bx, st], key, 384, 128)
