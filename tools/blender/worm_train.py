"""
WORM TRAIN (src/creatures/species/worm_train.ts): the parts of the car-segment animal, each in its own rig frame
(segment frame: z forward, y up, the body axis at y = 0; legs along +z from the hip). Parts:
  car      the shell of one car: fluted horn plate over flesh, teal and orange stripe, roof spiracles, window sockets
           with heavy flesh lids, a door-mouth down each flank (lips, teeth), knuckled hip sockets, belly ribs
  gangB    the fleshy concertina gangway reaching back into the next car;  gangF  the stub in front
  cab      the head's blunt nose: lamp rim, window lids, the throat behind the face doors, the bone pilot comb
  tailcap  the last car's rounded end, the coupler hook and a limp tail
  win      the six dead window-eyes of a car (emissive)    cabwin  the cab's two eyes, blind, red markers (emissive)
  tailwin  the red tail lamps (emissive)                    lamp    the headlamp eye (emissive)
  jawL/R   the face doors, hinged at their outer edge, teeth along the meeting edge
  pan      the folded bone pantograph                       femur / tibia  one leg, a human kneecap at the knee
worm_larva.py builds the same parts for the larva (soft, pale, unhardened plate) at the larva's texel size.
"""
import os
from blkit import *

LARVA = globals().get('LARVA', False)
reset(16)

SEG_L, HW, UP, DN = 2.5, 0.84, 0.78, 0.66
LEG_L1, LEG_L2 = 1.7, 2.0
WINZ = (-0.74, 0.0, 0.74)

M_SHELL = material('wt_shell', grain=(90, 0.08), ao=(0.03, 0.6), cav=0.14, surf='steel')
M_FLESH = material('wt_flesh', grain=(60, 0.1), ao=(0.03, 0.7), fleck=(90, 0.76, 0.5, 0xffe0e0), cav=0.12, surf='wet', gloss=0.5)
M_CHIT = material('wt_chitin', grain=(70, 0.1), ao=(0.02, 0.6), cav=0.18, surf='organic', gloss=0.3)
M_BONE = material('wt_bone', grain=(80, 0.1), ao=(0.015, 0.6), cav=0.12, surf='matte')
M_EYE = material('wt_eye', grain=(200, 0.03), ao=(0.004, 0.3), surf='glass', gloss=0.8)

SH0, SH1 = (0xc89c94, 0xdcb4a8) if LARVA else (0x8c948e, 0xaab0a8)   # plate: the larva's has not hardened yet
FL0, FL1 = (0x9a4a52, 0xd88a88) if LARVA else (0x7a3a42, 0xc87a78)
TEAL, ORANGE = (0x6aa8a0, 0xe8a070) if LARVA else (0x2a8a84, 0xe07a2a)

def sring(z, k, n=64, p=3.4, flute=True):
    """one cross-section of the car: a superellipse, wider below the waist, fluted along the flanks"""
    out = []
    for i in range(n):
        th = i / n * math.pi * 2                            # 0 = right flank, pi/2 = roof
        c, s = math.cos(th), math.sin(th)
        x = HW * k * math.copysign(abs(c) ** (2 / p), c)
        y = (UP if s > 0 else DN) * k * math.copysign(abs(s) ** (2 / p), s)
        if flute and -0.45 < s < 0.75:
            f = 0.011 * k * (0.5 + 0.5 * math.cos(th * 46))
            x += math.copysign(f, c)
        out.append((x, y, z))
    return out

def ab_of(g):
    """0 at the belly .. 1 on the roof, from the section shape"""
    return np.clip(0.5 + 0.5 * np.arctan2(g[:, 1] / UP, np.abs(g[:, 0]) / HW) / (math.pi / 2), 0, 1)

def side_hole(g, z0, hw=0.3, hh=0.25, y0=0.22):
    """how far inside a window's rounded rectangle on the flank a point is (1 deep inside .. 0 at the edge)"""
    du = np.abs(g[:, 2] - z0) / hw; dv = np.abs(g[:, 1] - y0) / hh
    d = (du ** 4 + dv ** 4) ** 0.25
    return smooth(1.05, 0.75, d) * (np.abs(g[:, 0]) > HW * 0.6)

def shell_col(g, n, cab=False):
    ab = ab_of(g)
    c = hexmix(SH0, SH1, smooth(-0.6, 0.6, nz(g, 3, 1, 2)))
    groove = 0.5 + 0.5 * np.cos(np.arctan2(g[:, 1], g[:, 0]) * 46)
    c = c * (0.86 + 0.14 * groove)[:, None]
    c = np.where((np.abs(ab - 0.36) < 0.045)[:, None], hexmix(TEAL, TEAL, 0), c)
    c = np.where((np.abs(ab - 0.43) < 0.025)[:, None], hexmix(ORANGE, ORANGE, 0), c)
    roof = smooth(0.78, 0.84, ab)
    c = c + (C(0x464c48 if not LARVA else 0x9a7a74) - c) * roof[:, None]
    # grime run down from the roof in streaks; tears weeping from under each window
    st = smooth(0.55, 0.8, nz(g * [1, 0.08, 6], 2.5, 4)) * smooth(0.45, 0.75, ab)
    c = c + (C(0x3a3428) - c) * (st * 0.55)[:, None]
    for z0 in WINZ:
        tr = smooth(0.06, 0.0, np.abs(g[:, 2] - z0 - 0.12 * np.sin(z0 * 7)) - 0.01 * nz(g, 20, 5)) * smooth(0.0, -0.05, g[:, 1]) * smooth(-0.5, -0.1, g[:, 1])
        c = c + (C(0x6a1a1a) - c) * (tr * 0.85)[:, None]
    belly = smooth(0.24, 0.16, ab)
    rib = 0.5 + 0.5 * np.sin(g[:, 2] * 14)
    fl = hexmix(FL0, FL1, rib * 0.7 + 0.3 * smooth(-0.5, 0.5, nz(g, 6, 6)))
    return c + (fl - c) * belly[:, None]

def flesh_col(g, n, seed=7):
    c = hexmix(FL0, FL1, smooth(-0.6, 0.6, nz(g, 9, seed, 2)))
    v = smooth(0.82, 0.95, np.abs(nz(g * [1, 1, 1], 7, seed + 1)) * 0 + 1 - np.abs(nz(g, 5, seed + 2)))
    return c + (C(0x4a1028) - c) * (v * 0.7)[:, None]

def bone_col(g, n, a=0xd8ccb0, b=0xf0e6cc):
    return hexmix(a, b, smooth(-0.5, 0.6, nz(g, 14, 9, 2)))

def eye_ball(name, c, r, m, warm=True, red=False, seed=0):
    """a clouded eye in a lit carriage window: warm glow round the edge, milky eye, grey iris, a pin pupil, veins"""
    e = ellipsoid(name, c, r, m, 12)
    cc = np.asarray(c); ax = np.asarray(m[:3, :3] @ np.array([1.0, 0, 0])) if m is not None else np.array([1.0, 0, 0])
    def col(g, n):
        d = g - cc
        loc = d @ (m[:3, :3] if m is not None else np.eye(3))
        u = loc[:, 2] / r[2]; v = loc[:, 1] / r[1]; w = loc[:, 0] / r[0]
        rr = np.hypot(u * 1.15, v * 1.3)
        if red:
            base = hexmix(0x7a0808, 0xff3820, smooth(0.9, 0.2, rr))
            return np.where((rr < 0.25)[:, None], C(0xffd0a0, len(g)), base)
        glow = hexmix(0xffe8b0, 0xd89040, smooth(0.5, 1.0, rr))
        milk = hexmix(0xe8e4d4, 0xb8b0a0, smooth(0.2, 0.75, rr))
        iris = hexmix(0x9aa8a0, 0x5a6a64, smooth(0.0, 0.32, rr))
        o = np.where((rr < 0.78)[:, None], milk, glow)
        o = np.where((rr < 0.34)[:, None], iris, o)
        o = np.where((rr < 0.1)[:, None], C(0x101414, len(g)), o)
        vein = smooth(0.9, 0.97, 1 - np.abs(nz(g, 40, seed + 3))) * (rr > 0.34) * (rr < 0.8)
        return o + (C(0xa02828) - o) * (vein * 0.8)[:, None]
    paint(e, col); give(e, M_EYE)
    return e

# ------------------------------------------------------------------------------------------------ the car
def build_car(zs, ks, name, cap_front=None, cap_back=None):
    rows = [sring(z, k) for z, k in zip(zs, ks)]
    ob = grid_mesh(name, rows, close_u=True, cap=True)
    subdiv_edges(ob, 1)
    def dent(g):
        out = g.copy()
        for z0 in WINZ:
            h = side_hole(g, z0)
            out[:, 0] -= np.sign(g[:, 0]) * h * 0.07
        return out
    return ob

def car_parts():
    P = []
    zs = list(np.linspace(-SEG_L / 2, SEG_L / 2, 26))
    ks = [0.9 + 0.1 * smooth(-1.25, -1.0, z) * smooth(1.25, 1.0, z) for z in zs]
    sh = build_car(zs, ks, 'car_shell')
    # the window sockets pushed in, the doors' seam pinched, the plate seams near the ends sunk for the flesh to bulge
    def wsock(g):
        out = g.copy()
        for z0 in WINZ:
            out[:, 0] -= np.sign(g[:, 0]) * side_hole(g, z0) * 0.08
        for z0, sx in ((0.37, 1), (-0.37, -1)):
            k = smooth(0.05, 0.0, np.abs(g[:, 2] - z0)) * (g[:, 0] * sx > HW * 0.5) * smooth(-0.45, -0.3, g[:, 1]) * smooth(0.62, 0.5, g[:, 1])
            out[:, 0] -= np.sign(g[:, 0]) * k * 0.05
        for z0 in (-1.08, 1.08):
            k = smooth(0.06, 0.0, np.abs(g[:, 2] - z0))
            out[:, 0] *= 1 - k * 0.05; out[:, 1] *= 1 - k * 0.05
        return out
    warp(sh, wsock)
    paint(sh, shell_col, edge=0xe8eae4 if not LARVA else 0xf0d8d0)
    assign(sh, [M_SHELL, M_FLESH], lambda g, n: (ab_of(g) < 0.2).astype(int))
    P.append(sh)
    # flesh bulging out of the end seams
    for z0 in (-1.08, 1.08):
        ring = sring(z0, 0.93, 40, flute=False)
        f = skin_tube(f'seam{z0}', ring + [ring[0], ring[1]], [0.035], 1)
        warp(f, lambda g: g * (1 + 0.04 * nz(g, 9, 11))[:, None] ** 0)
        displace(f, lambda g, n: 0.012 * nz(g, 12, 12))
        paint(f, flesh_col); give(f, M_FLESH); P.append(f)
    # heavy flesh lids round every window, the upper one drooping
    for sx in (-1, 1):
        for z0 in WINZ:
            pts = []
            for t in np.linspace(0, 1, 25)[:-1]:
                a = t * math.pi * 2
                ca, sa = math.cos(a), math.sin(a)
                u = 0.32 * math.copysign(abs(ca) ** 0.5, ca); v = 0.27 * math.copysign(abs(sa) ** 0.5, sa)
                pts.append((sx * (HW * 0.99), 0.22 + v - (0.05 if sa > 0.3 else 0) * sa, z0 + u))
            r = [0.05 if p[1] > 0.3 else 0.03 for p in pts]
            lid = skin_tube(f'lid{sx}{z0}', pts + pts[:2], r + r[:2], 1)
            displace(lid, lambda g, n: 0.01 * nz(g, 20, 13))
            paint(lid, lambda g, n: flesh_col(g, n, 21)); give(lid, M_FLESH); P.append(lid)
    # a door-mouth down each flank: two puckered lips with crooked teeth in the seam
    for z0, sx in ((0.37, 1), (-0.37, -1)):
        for dz in (-0.045, 0.045):
            pts = [(sx * HW * 0.95, y, z0 + dz + 0.008 * math.sin(y * 9)) for y in np.linspace(-0.42, 0.58, 9)]
            lip = skin_tube(f'lip{sx}{dz}', pts, [0.012, 0.03, 0.036, 0.03, 0.034, 0.03, 0.036, 0.03, 0.012], 1)
            paint(lip, lambda g, n: hexmix(0x8a2a3a, 0xc85a60, smooth(-0.5, 0.5, nz(g, 18, 14)))); give(lip, M_FLESH); P.append(lip)
        for i in range(9):
            y = -0.32 + i * 0.1
            tl = 0.03 + 0.025 * abs(math.sin(i * 2.7))
            tt = cyl(f'tooth{sx}{i}', (sx * HW * 0.97, y, z0 + (0.02 if i % 2 else -0.02)), 0.012, tl, 5, RY(0) @ RX(math.pi / 2 * (1 if i % 2 else -1)), r2=0.002)
            paint(tt, lambda g, n: bone_col(g, n, 0xc8b890, 0xece0c0)); give(tt, M_BONE); P.append(tt)
    # knuckled hip sockets where the legs go in
    for sx in (-1, 1):
        for z0 in (-0.7, 0.7):
            b = blob(f'hip{sx}{z0}', lambda x, y, z: (x * 0.2, y * 0.2, z * 0.24), 10)
            xform(b, T(sx * HW * 0.88, -0.36, z0))
            displace(b, lambda g, n: 0.03 * np.abs(nz(g, 14, 15)) - 0.012)
            paint(b, lambda g, n: flesh_col(g, n, 23)); give(b, M_FLESH); P.append(b)
    # belly ribs; spiracles along the roof, ringed and dark inside
    for i in range(5):
        e = ellipsoid(f'rib{i}', (0, -DN * 0.9, -0.9 + i * 0.45), (HW * 0.6, 0.09, 0.11), None, 10)
        paint(e, lambda g, n: flesh_col(g, n, 25)); give(e, M_FLESH); P.append(e)
    for i, z0 in enumerate((-0.8, 0.05, 0.85)):
        rim = torus(f'spir{i}', 0.12, 0.045, 14, 6, (0.08 * (1 if i % 2 else -1), UP * 0.985, z0))
        paint(rim, lambda g, n: flesh_col(g, n, 27)); give(rim, M_FLESH); P.append(rim)
        hole = ellipsoid(f'spirh{i}', (0.08 * (1 if i % 2 else -1), UP * 0.975, z0), (0.1, 0.03, 0.1), None, 8)
        paint(hole, lambda g, n: C(0x1a0408, len(g))); give(hole, M_FLESH); P.append(hole)
    return join(P, 'car')

def win_parts():
    P = []
    for sx in (-1, 1):
        for j, z0 in enumerate(WINZ):
            P.append(eye_ball(f'w{sx}{j}', (sx * (HW * 0.93), 0.22, z0), (0.05, 0.24, 0.29), None, seed=j * 3 + (sx > 0)))
    return join(P, 'win')

def bellows(name, z0, z1, k0, k1, folds):
    zs = list(np.linspace(z0, z1, folds * 4 + 1))
    rows = []
    for i, z in enumerate(zs):
        t = i / (len(zs) - 1)
        k = k0 + (k1 - k0) * t
        k *= 1 + 0.06 * math.cos(i / 4 * math.pi * 2)
        rows.append(sring(z, k, 40, 3.0, flute=False))
    ob = grid_mesh(name, rows, close_u=True, cap=True)
    displace(ob, lambda g, n: 0.015 * nz(g, 6, 31))
    def col(g, n):
        c = flesh_col(g, n, 33)
        cr = smooth(0.7, 1.0, np.cos((g[:, 2] - z0) / (z1 - z0) * folds * math.pi * 2))
        return c + (C(0x3a0a18) - c) * (cr * 0.6)[:, None]
    paint(ob, col); give(ob, M_FLESH)
    return ob

# ------------------------------------------------------------------------------------------------ cab, tail, jaws, lamp
def cab_parts():
    P = []
    zs = [SEG_L / 2 - 0.05, 1.42, 1.58, 1.72, 1.82, 1.88]
    ks = [0.9, 0.88, 0.83, 0.75, 0.64, 0.5]
    rows = [sring(z, k, 64) for z, k in zip(zs, ks)]
    ob = grid_mesh('cab_shell', rows, close_u=True, cap=True)
    subdiv_edges(ob, 1)
    paint(ob, shell_col, edge=0xe8eae4)
    assign(ob, [M_SHELL, M_FLESH], lambda g, n: (ab_of(g) < 0.2).astype(int)); P.append(ob)
    # the throat behind the doors: a dark gullet ringed with teeth going down
    th = ellipsoid('throat', (0, -0.15, 1.84), (0.44, 0.34, 0.1), None, 12)
    paint(th, lambda g, n: hexmix(0x2a0610, 0x8a2a3a, smooth(0.1, 0.4, np.hypot(g[:, 0] / 0.44, (g[:, 1] + 0.15) / 0.34)))); give(th, M_FLESH); P.append(th)
    for i in range(14):
        a = i / 14 * math.pi * 2
        t = cyl(f'gt{i}', (math.cos(a) * 0.3, -0.15 + math.sin(a) * 0.22, 1.9), 0.02, 0.07, 5, look((-math.cos(a), -math.sin(a), -0.6)), r2=0.003)
        paint(t, lambda g, n: bone_col(g, n, 0xc8b890, 0xece0c0)); give(t, M_BONE); P.append(t)
    # flesh round the lamp and the cab windows
    rim = torus('lamprim', 0.29, 0.055, 20, 8, (0, 0.5, 1.8), RX(math.pi / 2))
    displace(rim, lambda g, n: 0.012 * nz(g, 16, 35))
    paint(rim, lambda g, n: flesh_col(g, n, 37)); give(rim, M_FLESH); P.append(rim)
    for sx in (-1, 1):
        lid = torus(f'cwl{sx}', 0.23, 0.045, 18, 7, (sx * 0.4, 0.27, 1.78), RX(math.pi / 2) @ S(1.1, 1, 0.85) @ RY(0))
        warp(lid, lambda g, sx=sx: g - np.stack([0 * g[:, 0], smooth(0.27, 0.45, g[:, 1]) * 0.03, 0 * g[:, 0]], 1))
        paint(lid, lambda g, n: flesh_col(g, n, 39)); give(lid, M_FLESH); P.append(lid)
    # the pilot: a comb of bone prongs under the face
    for i in range(-3, 4):
        pr = cyl(f'pil{i}', (i * 0.12, -0.56, 1.66), 0.045, 0.42 - abs(i) * 0.03, 6, look((i * 0.08, -0.5, 1.0)), r2=0.006)
        paint(pr, lambda g, n: bone_col(g, n)); give(pr, M_BONE); P.append(pr)
    return join(P, 'cab')

def cabwin_parts():
    P = []
    for sx in (-1, 1):
        P.append(eye_ball(f'cw{sx}', (sx * 0.4, 0.27, 1.8), (0.22, 0.19, 0.07), RY(math.pi / 2) @ RY(-sx * 0.3), seed=40 + sx))
        P.append(eye_ball(f'mk{sx}', (sx * 0.52, -0.33, 1.73), (0.07, 0.07, 0.05), None, red=True))
    bl = box('blind', (0, 0.66, 1.73), (0.6, 0.1, 0.05), RX(-0.5), bevel=0.01)
    paint(bl, lambda g, n: np.where(((np.abs(g[:, 1] - 0.66) < 0.02) & (np.sin(g[:, 0] * 60) > 0.2) & (nz(g, 20, 41) > -0.1))[:, None], C(0x2a2018, len(g)), C(0xfff0c8, len(g))))
    give(bl, M_EYE); P.append(bl)
    return join(P, 'cabwin')

def tail_parts():
    P = []
    zs = [-SEG_L / 2 + 0.05, -1.45, -1.62, -1.76, -1.85]
    ks = [0.9, 0.86, 0.76, 0.6, 0.36]
    rows = [sring(z, k, 64) for z, k in zip(zs, ks)]
    ob = grid_mesh('tail_shell', rows, close_u=True, cap=True)
    subdiv_edges(ob, 1)
    paint(ob, shell_col, edge=0xe8eae4)
    assign(ob, [M_SHELL, M_FLESH], lambda g, n: (ab_of(g) < 0.2).astype(int)); P.append(ob)
    hk = skin_tube('hook', [(0, -0.3, -1.75), (0, -0.36, -2.0), (0, -0.28, -2.18), (0, -0.16, -2.14)], [0.07, 0.055, 0.04, 0.02], 1)
    paint(hk, lambda g, n: bone_col(g, n, 0x9a8a70, 0xc8b890)); give(hk, M_BONE); P.append(hk)
    tl = skin_tube('tail', [(0.05, -0.42, -1.7), (0.12, -0.62, -1.95), (0.02, -0.74, -2.25), (-0.1, -0.7, -2.5)], [0.05, 0.04, 0.03, 0.012], 1)
    paint(tl, lambda g, n: flesh_col(g, n, 43)); give(tl, M_FLESH); P.append(tl)
    return join(P, 'tailcap')

def tailwin_parts():
    return join([eye_ball(f'tw{sx}', (sx * 0.4, -0.2, -1.78), (0.09, 0.09, 0.05), None, red=True) for sx in (-1, 1)], 'tailwin')

def jaw(side):
    """door for side s, hinged at its outer edge (the part's origin), reaching to the face's middle"""
    P = []
    rows = []
    for y in np.linspace(-0.5, 0.14, 8):
        row = []
        for t in np.linspace(0, 1, 9):
            x = -side * 0.5 * t
            z = 0.13 * (1 - (1 - t) ** 2) * (1 - 0.3 * ((y + 0.18) / 0.32) ** 2)
            row.append((x, y, z))
        rows.append(row)
    pl = grid_mesh(f'door{side}', rows)
    solidify(pl, 0.05)
    if side < 0: flip(pl)
    paint(pl, lambda g, n: np.where((np.abs(g[:, 1] + 0.2) < 0.035)[:, None], C(TEAL, len(g)), shell_col(g * [1, 1, 0] + [0, 0, 0.5], n)), edge=0xe8eae4)
    give(pl, M_SHELL); P.append(pl)
    gum = skin_tube(f'gum{side}', [(-side * 0.49, y, 0.11) for y in np.linspace(-0.48, 0.12, 6)], [0.035], 1)
    paint(gum, lambda g, n: hexmix(0x8a2a3a, 0xc05a62, smooth(-0.5, 0.5, nz(g, 20, 45)))); give(gum, M_FLESH); P.append(gum)
    for i in range(8):
        y = -0.44 + i * 0.075
        L = 0.07 + 0.05 * abs(math.sin(i * 1.9 + side)) * (0.4 if i == 5 else 1)
        t = cyl(f'jt{side}{i}', (-side * 0.5, y, 0.11), 0.018, L, 5, look((-side, 0.15 * math.sin(i * 3), 0.2)), r2=0.002)
        paint(t, lambda g, n: bone_col(g, n, 0xc8b890, 0xf0e4c4)); give(t, M_BONE); P.append(t)
    return join(P, 'jawR' if side > 0 else 'jawL')

def lamp_part():
    e = ellipsoid('lamp', (0, 0, 0.02), (0.26, 0.26, 0.12), None, 14)
    def col(g, n):
        r = np.hypot(g[:, 0], g[:, 1]) / 0.26
        c = hexmix(0xffffff, 0xfff0a0, smooth(0.0, 0.4, r))
        c = c + (C(0xe89040) - c) * smooth(0.55, 0.95, r)[:, None]
        pupil = (np.abs(g[:, 1]) < 0.035) & (np.abs(g[:, 0]) < 0.13)                          # a goat's bar of a pupil
        return np.where(pupil[:, None], C(0x2a1808, len(g)), c)
    paint(e, col); give(e, M_EYE)
    return e

def pan_part():
    P = []
    for sx in (-0.18, 0.18):
        for pts, r in (([(sx, 0, -0.35), (sx * 0.7, 0.32, 0.05), (sx * 0.4, 0.55, -0.15)], [0.05, 0.04, 0.025]),
                       ([(sx, 0, 0.35), (sx * 0.7, 0.3, 0.1)], [0.045, 0.03])):
            for a, b, ra, rb in zip(pts[:-1], pts[1:], r[:-1], r[1:]):
                m = (np.add(a, b)) / 2
                P.append(skin_tube(f'pb{sx}{a[2]}{b[1]}', [a, tuple(m + [0, 0.02, 0]), b], [ra, (ra + rb) / 2 * 0.8, rb], 1))
            for p in pts:
                P.append(ellipsoid(f'pk{sx}{p[1]}{p[2]}', p, (0.06, 0.06, 0.06), None, 8))
    P.append(skin_tube('bar', [(-0.42, 0.56, -0.15), (0, 0.6, -0.15), (0.42, 0.56, -0.15)], [0.03, 0.04, 0.03], 1))
    for i in range(5):
        P.append(cyl(f'sp{i}', (-0.32 + i * 0.16, 0.62, -0.15), 0.016, 0.11, 5, look((0, 1, 0.1)), r2=0.002))
    ob = join(P, 'pan')
    paint(ob, lambda g, n: np.where((g[:, 1] > 0.66)[:, None], C(0xa8e0ff, len(g)), bone_col(g, n, 0x6a6458, 0xa89c84)))
    give(ob, M_BONE)
    return ob

def femur_part():
    P = []
    path = [(0, math.sin(t * math.pi) * 0.06, t * LEG_L1) for t in np.linspace(0, 1, 7)]
    sh = skin_tube('fem', path, [0.13, 0.12, 0.105, 0.1, 0.09, 0.08, 0.075], 1)
    def ridge(g):
        t = g[:, 2] / LEG_L1
        seg = 0.5 + 0.5 * np.cos(t * math.pi * 2 * 3)
        out = g.copy()
        rr = np.hypot(g[:, 0], g[:, 1] - np.sin(t * math.pi) * 0.06)
        k = 1 - 0.12 * smooth(0.8, 1.0, seg)
        out[:, 0] *= k; out[:, 1] = (g[:, 1] - np.sin(t * math.pi) * 0.06) * k + np.sin(t * math.pi) * 0.06
        return out
    warp(sh, ridge)
    paint(sh, lambda g, n: hexmix(0x1e2a26, 0x4a6a5e, smooth(-0.3, 0.9, n[:, 1]) * 0.7 + 0.3 * smooth(-0.5, 0.5, nz(g, 10, 51))), edge=0x7ad0c0)
    give(sh, M_CHIT); P.append(sh)
    for i in range(1, 7):
        t = i / 7
        sp = cyl(f'fs{i}', (0, math.sin(t * math.pi) * 0.06 + 0.09, t * LEG_L1), 0.018, 0.1, 5, look((0, 1, 0.5)), r2=0.002)
        paint(sp, lambda g, n: C(0x101412, len(g))); give(sp, M_CHIT); P.append(sp)
    hip = blob('fhip', lambda x, y, z: (x * 0.16, y * 0.16, z * 0.13), 10)
    paint(hip, lambda g, n: flesh_col(g, n, 53)); give(hip, M_FLESH); P.append(hip)
    # the knee: a human kneecap, pale and wrinkled, on an insect's leg
    kn = blob('knee', lambda x, y, z: (x * 0.12, y * 0.13 + 0.02 * (y > 0), z * 0.12), 12)
    xform(kn, T(0, 0.02, LEG_L1))
    displace(kn, lambda g, n: 0.006 * np.sin((g[:, 1] - 0.02) * 120) * (g[:, 2] > LEG_L1))
    paint(kn, lambda g, n: hexmix(0xb07a68, 0xe0b098, smooth(-0.2, 0.9, n[:, 1]))); give(kn, M_FLESH); P.append(kn)
    return join(P, 'femur')

def tibia_part():
    P = []
    L = LEG_L2 - 0.12
    path = [(0, -math.sin(t * math.pi) * 0.05, t * L) for t in np.linspace(0, 1, 8)]
    r = [max(0.02, 0.085 - i * 0.0095) for i in range(8)]
    sh = skin_tube('tib', path, r, 1)
    paint(sh, lambda g, n: hexmix(0x1e2a26, 0x4a6a5e, smooth(-0.3, 0.9, n[:, 1]) * 0.7 + 0.3 * smooth(-0.5, 0.5, nz(g, 10, 55))), edge=0x7ad0c0)
    give(sh, M_CHIT); P.append(sh)
    for i, s in ((2, 0.07), (5, 0.05)):
        t = i / 7
        k = ellipsoid(f'tk{i}', (0, -math.sin(t * math.pi) * 0.05 + 0.03, t * L), (s, s * 1.2, s * 1.3), None, 8)
        paint(k, lambda g, n: hexmix(0x2a3a34, 0x5a7a6e, smooth(-0.3, 0.9, n[:, 1]))); give(k, M_CHIT); P.append(k)
    cl = skin_tube('claw', [(0, 0, L - 0.02), (0, -0.06, L + 0.1), (0, -0.16, L + 0.15), (0, -0.24, L + 0.12)], [0.03, 0.025, 0.015, 0.004], 1)
    paint(cl, lambda g, n: C(0x16120e, len(g))); give(cl, M_CHIT); P.append(cl)
    # and a pale fingernail on the back of the hook
    nl = ellipsoid('nail', (0, 0.0, L + 0.05), (0.028, 0.012, 0.045), RX(-0.6), 8)
    paint(nl, lambda g, n: hexmix(0xd8b8a0, 0xf0d8c4, smooth(-0.5, 0.5, nz(g, 40, 57)))); give(nl, M_BONE); P.append(nl)
    return join(P, 'tibia')

# ------------------------------------------------------------------------------------------------ assemble
objs = [car_parts(), win_parts(),
        bellows('gangB', -SEG_L / 2 + 0.05, -SEG_L / 2 - 0.44, 0.8, 0.7, 4), bellows('gangF', SEG_L / 2 - 0.05, SEG_L / 2 + 0.2, 0.82, 0.74, 2),
        cab_parts(), cabwin_parts(), tail_parts(), tailwin_parts(), jaw(1), jaw(-1), lamp_part(), pan_part(), femur_part(), tibia_part()]
for o in objs: o.data.name = o.name
NAME = 'worm_larva' if LARVA else 'worm_train'
K = 0.5 if LARVA else 1.0
finish_pixel(objs, NAME, tpm=13.6 if LARVA else 34, poly=int(17000 * K), max_size=384, spikes=0.95,
             polys={k: int(v * K) for k, v in {'car': 3200, 'win': 360, 'gangB': 420, 'gangF': 200, 'cab': 1700, 'cabwin': 260, 'tailcap': 700,
                                                 'tailwin': 80, 'jawR': 300, 'jawL': 300, 'lamp': 160, 'pan': 420, 'femur': 380, 'tibia': 300}.items()},
             density={'win': 1.6, 'cabwin': 1.8, 'lamp': 1.6, 'tailwin': 1.5, 'femur': 1.3, 'tibia': 1.4, 'jawR': 1.2, 'jawL': 1.2})
