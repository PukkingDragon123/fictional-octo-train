"""
THE KAPPA (Kisaragi, src/creatures/species/yk_kappa.ts): every body part of the pond's inhabitant, one mesh per
rig part in that part's own frame (rig units; the rig scales its body by 1.7), at the rest pose the animation
starts from (trunk upright, limbs hanging). What stays in code: the skull's eyeballs and blinking lids and the water
in the dish.

A starved thing on all fours: wet, drowned skin, grey-green going to ochre, veined and blotched, warty, with sores;
the spine a ridge of knuckles through slack skin, ribs standing out, shoulder blades jutting, a slack belly pouch;
a shell low on the back, its horn scutes cracked and several torn clean off over raw wet flesh where leeches feed
and a cluster of small wet eyes look out of the meat; a long ringed neck with a wattle; a flat snapping-turtle skull with a hooked horn beak
and crowded human teeth along it, sunk sockets, the bone dish in the crown, lank wet hair; arms far too long with
an extra knuckle in each forearm and a flap of skin; long webbed fingers with horn claws; webbed splayed feet.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)

# ------------------------------------------------------------------ materials (one per surface; all baked into one image)
M_SKIN = material('k_skin', grain=(140, 0.12), ao=(0.012, 0.65), fleck=(190, 0.78, 0.5, 0xdcecd4), cav=0.04, surf='wet')
M_HORN = material('k_horn', grain=(260, 0.12), ao=(0.006, 0.5), cav=0.15, surf='organic')
M_BONE = material('k_bone', grain=(300, 0.08), ao=(0.004, 0.55), surf='ceramic')
M_FLESH = material('k_flesh', grain=(200, 0.16), ao=(0.01, 0.6), fleck=(220, 0.72, 0.6, 0xf0c8c0), surf='wet')
M_HAIR = material('k_hair', grain=(400, 0.2), ao=(0.006, 0.4), fleck=(300, 0.8, 0.35, 0x8a9a90), surf='wet')
M_SCUTE = material('k_scute', grain=(160, 0.14), ao=(0.012, 0.7), fleck=(150, 0.8, 0.35, 0xb8c0a0), cav=0.1, surf='organic')
M_WEB = material('k_web', grain=(180, 0.1), ao=(0.006, 0.35), surf='wet')
M_EYE = material('k_eye', grain=(700, 0.03), ao=(0.003, 0.35), surf='glass')
M_LEECH = material('k_leech', grain=(300, 0.08), ao=(0.004, 0.3), fleck=(260, 0.7, 0.6, 0x9a8a70), surf='wet')

# ------------------------------------------------------------------ the skin: colour and surface
def skin_col(g, n, pale=None, dark_tips=None, seed=0):
    """drowned skin: grey-green to ochre, mottled, blotched darker, blue-grey veins, pale warts, a few sores"""
    f = np.round(smooth(-0.55, 0.55, nz(g, 30, seed + 1, 3)) * 4) / 4                              # crisp mottling
    c = hexmix(0x45554a, 0x7c8c70, f)
    c = c + (C(0x8a7c42) - c) * (smooth(0.25, 0.7, nz(g, 9, seed + 2, 2)) * 0.4)[:, None]          # ochre bloom
    bl = smooth(0.36, 0.42, nz(g, 16, seed + 3, 3))
    c = c + (C(0x26321f) - c) * (bl * 0.6)[:, None]                                               # sodden blotches
    v = np.abs(nz(g, 26, seed + 4, 2))
    c = c + (C(0x3a4a66) - c) * (smooth(0.05, 0.0, v) * 0.7)[:, None]                             # veins
    if pale is not None:
        k = np.clip(np.asarray(pale, float), 0, 1)
        c = c + (C(0x9c9e78) - c) * (k * 0.6)[:, None]
    if dark_tips is not None:
        k = np.clip(np.asarray(dark_tips, float), 0, 1)
        c = c + (C(0x222a1e) - c) * (k * 0.7)[:, None]
    f1, _ = cells(g, 55, seed + 5)
    c = c + (C(0x2e3a28) - c) * (smooth(0.2, 0.14, f1) * smooth(0.08, 0.12, f1) * 0.5)[:, None]   # each wart's shadowed rim
    c = c + (C(0xc4cca8) - c) * (smooth(0.11, 0.05, f1) * 0.85)[:, None]                          # warts
    s1, _ = cells(g, 18, seed + 6)
    sm = smooth(0.45, 0.6, nz(g, 6, seed + 7)) * smooth(0.22, 0.12, s1)
    c = c + (C(0x6a2622) - c) * (sm * 0.9)[:, None]                                               # sores
    c = c + (C(0xc4b48c) - c) * (smooth(0.26, 0.2, s1) * smooth(0.12, 0.2, s1) * smooth(0.45, 0.6, nz(g, 6, seed + 7)) * 0.6)[:, None]
    return c

def skin_disp(g, n, seed=0, warts=1.0, wrinkle=1.0, lump=1.0):
    f1, _ = cells(g, 55, seed + 5)
    d = smooth(0.17, 0.03, f1) * 0.0034 * warts                                                   # raised warts
    s1, _ = cells(g, 18, seed + 6)
    d -= smooth(0.45, 0.6, nz(g, 6, seed + 7)) * smooth(0.2, 0.06, s1) * 0.003                    # sores sunk in
    d += np.abs(nz(g, 120, seed + 8)) * -0.0012 * wrinkle + nz(g, 30, seed + 9) * 0.0022 * lump
    return d

def skin_piece(pieces, name, voxel, target, disp=None, seed=0, pale_fn=None, tips_fn=None, relax_it=1):
    """fuse skin pieces into one watertight hide, press in warts and wrinkles, cut down, colour"""
    ob = join(pieces, name)
    remesh(ob, voxel)
    relax(ob, 0.5, 2)
    displace(ob, lambda g, n: skin_disp(g, n, seed) + (disp(g, n) if disp else 0))
    if relax_it: relax(ob, 0.3, relax_it)
    decimate(ob, target)
    shade(ob)
    paint(ob, lambda g, n: skin_col(g, n, pale_fn(g, n) if pale_fn else None, tips_fn(g, n) if tips_fn else None, seed), edge=0xb8c4a8)
    give(ob, M_SKIN)
    return ob

def hard(ob, mat, col_fn, sharp=None, edge=None):
    shade(ob, sharp)
    paint(ob, col_fn, edge=edge)
    give(ob, mat)
    return ob

def tooth(name, base, down, h, w, rot=0.0, lean=0.0, kind='incisor'):
    """a human tooth: a flattened tapering crown on a root, pointing along `down` from `base`"""
    def f(x, y, z):
        t = (y + 1) / 2                                   # 0 at the tip, 1 at the gum
        taper = 0.55 + 0.45 * smooth(0.0, 0.45, t) if kind != 'canine' else 0.25 + 0.75 * smooth(0.0, 0.6, t)
        return x * w * taper, (0.85 - t) * h, z * w * 0.62 * taper
    ob = blob(name, f, 2)
    xform(ob, M(T(*base), look(down), RY(rot), RZ(lean)))
    return ob

def teeth_row(name, curve, n, down, h, w, seed, gaps=(), flip=False):
    """crowded, crooked human teeth along a curve (t -> point): sizes uneven, some leaning, a few missing"""
    rng = random.Random(seed)
    out = []
    for i in range(n):
        if i in gaps: continue
        t = (i + 0.5) / n
        p = np.array(curve(t))
        mid = 1 - abs(t - 0.5) * 2
        kind = 'canine' if abs(abs(t - 0.5) - 0.28) < 0.04 else 'incisor'
        hh = h * (0.75 + 0.5 * mid) * rng.uniform(0.8, 1.15)
        ww = w * rng.uniform(0.8, 1.1) * (1.15 if kind == 'canine' else 1.0)
        d = np.array(down) + np.array([rng.uniform(-0.25, 0.25), 0, rng.uniform(-0.2, 0.3)])
        out.append(tooth(f'{name}{i}', p, d, hh, ww, rot=rng.uniform(-0.5, 0.5) + (t - 0.5) * 1.6, lean=rng.uniform(-0.15, 0.15), kind=kind))
    ob = join(out, name)
    def col(g, nn):
        c = hexmix(0xe8dcb8, 0xf6eedc, smooth(-0.5, 0.5, nz(g, 400, seed)))
        stain = smooth(0.3, 0.6, nz(g, 260, seed + 1))
        return c + (C(0xa89a58) - c) * (stain * 0.5)[:, None]
    return hard(ob, M_BONE, col, sharp=None, edge=0xfffcf0)

# ------------------------------------------------------------------ the trunk (hip frame: upright, y 0.02..0.52)
def bodyR(yn):
    return 0.086 + 0.04 * np.sin(np.pi * np.minimum(1, (1 - yn) * 1.1)) + np.where(yn > 0.8, (yn - 0.8) * 0.2, 0)
def backZ(yn):
    return -bodyR(yn) * 0.8 + yn * yn * 0.04
SX, SY, SZ, CY, CZ = 0.2, 0.21, 0.11, 0.15, -0.1
SHELL = M(T(0, CY, CZ), RX(0.3))
SHELL_INV = np.linalg.inv(SHELL)
def to_shell(g):
    return (np.c_[g, np.ones(len(g))] @ SHELL_INV.T)[:, :3]

def torso_fn(x, y, z):
    yn = (y + 1) / 2
    r = bodyR(yn)
    sag = np.maximum(0, z) * np.maximum(0, 0.55 - yn) * 0.7
    X = x * r * (1 + sag * 0.15)
    Y = 0.02 + yn * 0.5 - sag * 0.1
    Z = z * r * np.where(z > 0, 1.04 + sag * 1.3, 0.8) + yn * yn * 0.04
    return X, Y, Z

def build_trunk():
    P = [blob('torso', torso_fn, 22)]
    # the spine: knuckles of vertebrae standing up through the skin of the back, transverse knobs either side
    for k in range(7):
        yn = 0.58 + k * 0.068; y = 0.02 + yn * 0.5; z = float(backZ(yn)); h = 0.036 + math.sin(k / 6 * math.pi) * 0.016
        rot = look((0, 0.35, -1))
        P.append(ellipsoid(f'vert{k}', (0, y, z + 0.006), (0.018, h * 0.7, 0.025), rot, 8))
        for sx in (-1, 1):
            P.append(ellipsoid(f'tp{k}{sx}', (sx * 0.024, y, z + 0.006), (0.012, 0.007, 0.011), rot, 6))
    # shoulder blades jutting
    for s in (-1, 1):
        P.append(ellipsoid(f'scap{s}', (s * 0.075, 0.43, float(backZ(0.84)) + 0.012), (0.05, 0.016, 0.07), M(look((s * 0.3, 0.2, -1)), RY(s * 0.3)), 10))
    # collarbones over a hollow throat
    for s in (-1, 1):
        P.append(skin_tube(f'clav{s}', [(s * 0.012, 0.505, 0.07), (s * 0.07, 0.5, 0.06), (s * 0.15, 0.505, 0.01)], [0.008, 0.011, 0.009], sub=1))
    # the belly: a slack pouch of skin hanging under it
    P.append(blob('belly', lambda x, y, z: (x * 0.082, 0.12 + y * 0.078 - np.maximum(0, -y) * 0.012, 0.105 + z * 0.062 + np.maximum(0, -y) * 0.035), 12))
    # the fat fold of skin round the shell's rim
    loop = []
    for i in range(65):
        a = i / 64 * math.pi * 2
        loop.append((math.cos(a) * SX * 1.03, math.sin(a) * SY * 1.03, 0.006 + math.sin(a * 5) * 0.004))
    rim = sweep('rim', None, lambda t: [(math.cos(b) * 0.017, math.sin(b) * 0.017) for b in np.linspace(0, 2 * math.pi, 12, endpoint=False)], path=loop, up=(0, 0, 1), caps=False)
    xform(rim, SHELL)
    P.append(rim)
    def disp(g, n):
        yn = (g[:, 1] - 0.02) / 0.5
        a = np.arctan2(g[:, 2] - yn * yn * 0.04, np.abs(g[:, 0]))
        side = smooth(-0.7, -0.25, a) * smooth(1.35, 0.95, a) * smooth(0.4, 0.46, yn) * smooth(0.9, 0.84, yn)
        ribs = np.zeros(len(g))
        for k in range(6):
            yk = 0.46 + k * 0.075 - 0.035 * np.clip(a, 0, 1.2)
            ribs += np.exp(-((yn - yk) / 0.013) ** 2)
        d = (ribs * 0.011 - 0.004) * side
        # belly creases: grooves across the pouch
        bc = np.exp(-((g[:, 0]) / 0.07) ** 2) * smooth(0.06, 0.1, g[:, 2]) * smooth(0.22, 0.16, g[:, 1]) * smooth(0.04, 0.07, g[:, 1])
        d -= bc * smooth(0.6, 0.95, np.sin(g[:, 1] * 200) ** 2) * 0.004
        return d
    def pale(g, n):
        return smooth(0.0, 0.8, n[:, 2]) * smooth(0.45, 0.1, (g[:, 1] - 0.02) / 0.5) + smooth(0.0, -0.8, n[:, 1]) * 0.5
    hide = skin_piece(P, 'trunk_skin', 0.003, 3300, disp, seed=10, pale_fn=pale)

    # the shell: a low dome of horn scutes laid like a turtle's (a row down the spine, four a side, a ring of
    # margins), cracked across, and several torn clean off: the wet meat under them, leeches in it, small eyes
    def shell_fn(x, y, z):
        rim_ = 1 - np.minimum(1, np.abs(z) * 4)
        X = x * SX * (1 + rim_ * 0.05); Y = y * SY * (1 + rim_ * 0.04)
        Z = np.where(z > 0, z * 0.03, z * SZ - rim_ * 0.01)
        return X, Y, Z
    sh = blob('shell', shell_fn, 26)
    xform(sh, SHELL)
    remesh(sh, 0.0021); relax(sh, 0.5, 2)
    NPL = 22
    TORN = (106, 107, 115, 203, 301, 312)                  # margins, a spine scute, a scute each side
    def plate_info(g):
        q = to_shell(g)
        w1, w2 = nz(g, 22, 51) * 0.035, nz(g, 22, 52) * 0.035   # the seams wander a little, like grown horn
        u, v = q[:, 0] / SX + w1, q[:, 1] / SY + w2
        r = np.hypot(u, v); ang = np.mod(np.arctan2(v, u), 2 * np.pi)
        fk = ang / (2 * np.pi / NPL); k = np.floor(fk).astype(int)
        marg = r > 0.8
        # spine scutes: five down the middle, their seams bowed; the costals either side fan out from the spine
        vb = v + 0.5 * u * u
        vi = np.clip(np.floor((vb + 0.8) / 0.32), 0, 4).astype(int)
        ca = np.arctan2(v - 0.05, np.abs(u) + 0.25)                       # -pi/2..pi/2 across each flank
        cf = (ca + 1.25) / 0.62
        ci = np.clip(np.floor(cf), 0, 3).astype(int)
        spine = np.abs(u) < 0.2 + 0.04 * np.cos(vb * 9.8)
        pid = np.where(marg, 100 + k, np.where(spine, 200 + vi, 300 + (u > 0) * 10 + ci))
        # distance (uv) to the nearest seam of the scute the point is in
        dm = np.where(marg, np.minimum(np.minimum(fk - k, 1 - (fk - k)) * (2 * np.pi / NPL) * r, r - 0.8), 0.8 - r)
        dv = np.abs((vb + 0.8) / 0.32 - np.round((vb + 0.8) / 0.32)) * 0.32
        dc = np.abs(cf - np.round(cf)) * 0.62 * np.hypot(np.abs(u) + 0.25, v - 0.05)
        ds = np.abs(np.abs(u) - (0.2 + 0.04 * np.cos(vb * 9.8)))
        de = np.where(marg, dm, np.minimum(dm, np.minimum(ds, np.where(spine, dv, dc))))
        return q, u, v, r, pid, de
    HOLES = [(-0.46, -0.18, 0.28), (0.0, 0.38, 0.2), (0.48, 0.16, 0.27), (0.12, -0.76, 0.16), (-0.64, 0.5, 0.14)]
    def hole_k(g, u, v):
        """how far inside a torn hole (> 0 inside): ragged shapes ripped through the scutes, not along them"""
        k = np.full(len(g), -9.0)
        for (hu, hv, hr) in HOLES:
            d = np.hypot(u - hu, (v - hv) * 1.15) / hr
            k = np.maximum(k, 1 - d + nz(g, 55, 53) * 0.32 + nz(g, 160, 63) * 0.1)
        return k
    def torn_mask(g, pid, de, u=None, v=None):
        if u is None:
            q = to_shell(g); u, v = q[:, 0] / SX, q[:, 1] / SY
        return hole_k(g, u, v) > 0
    def torn_thr(g):
        return 0.0
    def crack_of(g):
        f1, f2 = cells(g, 11, 54)
        return smooth(0.06, 0.0, f2 - f1) * smooth(-0.1, 0.25, nz(g, 9, 55))
    def sh_disp(g, n):
        q, u, v, r, pid, de = plate_info(g)
        back = smooth(-0.002, -0.006, q[:, 2])
        torn = torn_mask(g, pid, de, u, v)
        seam = np.exp(-(de / 0.018) ** 2)
        d = -0.0032 * seam + 0.0012 * np.sin(de * 160) * smooth(0.0, 0.05, de) * 0.5    # seams and growth rings
        d -= crack_of(g) * 0.0018
        fl = -0.0085 + nz(g, 70, 56, 2) * 0.0032 + smooth(0.1, 0.03, cells(g, 60, 57)[0]) * 0.0016
        d = np.where(torn, fl, d + nz(g, 200, 58) * 0.0008)
        return d * back
    displace(sh, sh_disp)
    relax(sh, 0.15, 1)
    decimate(sh, 4000)
    shade(sh, sharp=math.radians(55))
    def sh_col(g, n):
        q, u, v, r, pid, de = plate_info(g)
        pv = ((pid * 7919) % 97) / 97
        plate = hexmix(0x2a2012, 0x524026, smooth(-0.5, 0.5, nz(g, 40, 23)) * 0.6 + pv * 0.4)
        plate = plate + (C(0x34401c) - plate) * (smooth(0.2, 0.55, nz(g, 18, 24, 2)) * 0.6)[:, None]        # algae
        plate = plate + (C(0x8a7a4e) - plate) * (smooth(0.3, 0.0, np.abs(np.sin(de * 160))) * smooth(0.0, 0.05, de) * 0.22)[:, None]
        plate = plate + (C(0x0e0a06) - plate) * (np.exp(-(de / 0.016) ** 2) * 0.9)[:, None]
        plate = plate + (C(0x0a0806) - plate) * (crack_of(g) * 0.95)[:, None]
        hk = hole_k(g, u, v)
        torn = hk > 0
        # the broken edge of the horn round a hole: pale, raw, splintered
        plate = plate + (C(0xa8946a) - plate) * (smooth(-0.12, 0.0, hk) * (hk <= 0) * 0.55)[:, None]
        flesh = hexmix(0x34090c, 0x6a1c1c, smooth(-0.5, 0.5, nz(g, 60, 25, 2)))
        flesh = flesh + (C(0x9a5a50) - flesh) * (smooth(0.35, 0.6, nz(g, 120, 26)) * 0.4)[:, None]   # stretched pale
        flesh = flesh + (C(0x3a3020) - flesh) * (smooth(0.0, 0.1, -hk + 0.1) * 0.5)[:, None]          # silt round the edge
        flesh = flesh + (C(0xc8a050) - flesh) * (smooth(0.62, 0.75, nz(g, 150, 59)) * 0.6)[:, None]   # fat
        f1, f2 = cells(g, 45, 60)
        flesh = flesh + (C(0x3a1a3a) - flesh) * (smooth(0.04, 0.0, f2 - f1) * 0.55)[:, None]         # veins
        flesh = flesh + (C(0x1a0606) - flesh) * (smooth(-0.2, -0.6, nz(g, 70, 56, 2)) * 0.7)[:, None]   # deep pits
        c = plate + (flesh - plate) * torn[:, None]
        under = q[:, 2] > -0.002                                                                   # the plastron side
        c[under] = hexmix(0xb8a050, 0xd8c070, smooth(-0.5, 0.5, nz(g[under], 50, 27)))
        return c
    paint(sh, sh_col, edge=0x9a7a48)
    give(sh, M_SCUTE)
    # the wet meat is its own surface: the faces over torn plates take the flesh material
    def is_flesh(c, nn):
        q, u, v, r, pid, de = plate_info(c)
        return torn_mask(c, pid, de, u, v) & (q[:, 2] < -0.004)
    assign(sh, [M_SCUTE, M_FLESH], lambda c, nn: is_flesh(c, nn).astype(int))

    def on_dome(u, v, sink):
        """a point on the shell's back at (u, v), pushed along the dome's normal by sink, and that normal (shell frame)"""
        w = math.sqrt(max(0.0, 1 - u * u - v * v))
        p = np.array([u * SX, v * SY, -w * SZ])
        nrm = np.array([u / SX, v / SY, -w / SZ]); nrm /= np.linalg.norm(nrm)
        return p + nrm * sink, nrm
    # small wet eyes pushed up through the meat in clusters: amber, a goat's bar pupil, swollen lids round them
    eyes, lids = [], []
    EYE_AT = [(-0.48, -0.16, 0.014), (-0.38, -0.27, 0.009), (-0.55, -0.04, 0.0075), (0.02, 0.36, 0.011),
              (0.5, 0.2, 0.013), (0.42, 0.06, 0.008), (0.1, -0.78, 0.008)]
    for i, (u, v, re) in enumerate(EYE_AT):
        c0, nrm = on_dome(u, v, -0.0085 + re * 0.35)
        m_ = M(SHELL, T(*c0), look(nrm), RY(i * 1.3))
        e = quadsphere(f'eye{i}', 2); set_co(e, get_co(e) * re); xform(e, m_)
        ax = SHELL[:3, :3] @ nrm; tg = SHELL[:3, :3] @ M(look(nrm), RY(i * 1.3))[:3, :3] @ np.array([1.0, 0, 0])
        cw = (SHELL @ np.r_[c0, 1])[:3]
        def ecol(g, nn, ax=ax, tg=tg, cw=cw, re=re):
            d = (g - cw) / re
            k = d @ ax; side = d @ tg
            c = hexmix(0xd8c8a0, 0xe8d8b8, smooth(-0.5, 0.5, nz(g, 900, 61)))
            c = c + (C(0x9a2a24) - c) * (smooth(0.4, 0.0, k) * 0.7)[:, None]                       # bloodshot down in the lid
            iris = smooth(0.5, 0.6, k)
            c = c + (hexmix(0x8a5a10, 0xd0a030, smooth(0.6, 0.95, k)) - c) * iris[:, None]
            pupil = smooth(0.8, 0.84, k) * smooth(0.5, 0.35, np.abs(side))
            pupil = np.maximum(pupil, smooth(0.86, 0.9, k) * smooth(0.95, 0.6, np.abs(side)))
            return c + (C(0x050404) - c) * np.clip(pupil, 0, 1)[:, None]
        hard(e, M_EYE, ecol, edge=0xffffff)
        eyes.append(e)
        ring = [(math.cos(a) * re * 1.02, math.sin(a) * re * 1.02, 0.0) for a in np.linspace(0, 2 * math.pi, 11)]
        lid = sweep(f'elid{i}', None, lambda t, re=re: [(math.cos(b) * re * 0.3, math.sin(b) * re * 0.38) for b in np.linspace(0, 2 * math.pi, 6, endpoint=False)], path=ring, up=(0, 0, 1), caps=False)
        xform(lid, M(SHELL, T(*c0), look(nrm), RX(math.pi / 2), T(0, 0, -re * 0.15)))
        lids.append(lid)
    eye = join(eyes, 'shell_eyes')
    lid = join(lids, 'shell_lids')
    hard(lid, M_FLESH, lambda g, n: hexmix(0x2e1210, 0x5a2e26, smooth(-0.5, 0.5, nz(g, 400, 62))), edge=0xd89080)
    # freshwater limpets on the lower margin, leeches on the flank
    lims = []
    for k in range(5):
        a = -2.25 + k * 0.38; u, v = math.cos(a) * 0.86, math.sin(a) * 0.86
        q = math.sqrt(max(0, 1 - u * u - v * v))
        p = np.array([u * SX, v * SY, -q * SZ - 0.004])
        nrm = np.array([u / SX, v / SY, -q / SZ]); nrm /= np.linalg.norm(nrm)
        L = lathe(f'lim{k}', [(0, -0.003), (0.012, -0.003), (0.0115, 0.0005), (0.008, 0.0035), (0.002, 0.0062), (0, 0.0065)], 10)
        xform(L, M(SHELL, T(*p), look(nrm), RY(k)))
        lims.append(L)
    lim = join(lims, 'limpets')
    hard(lim, M_BONE, lambda g, n: hexmix(0x4a4a3a, 0x7a7660, smooth(-0.4, 0.4, nz(g, 500, 29))) * (0.75 + 0.25 * smooth(-0.3, 0.8, n[:, 1]))[:, None])
    lee = []
    for i, (x, y, z, a) in enumerate([(0.118, 0.26, 0.066, 0.4), (-0.108, 0.3, 0.048, -0.6), (0.098, 0.36, 0.02, 1.2)]):
        e = blob(f'leech{i}', lambda X, Y, Z: (X * 0.014 * (1 + Y * 0.3), Y * 0.042, Z * 0.0095), 3)
        xform(e, M(T(x, y, z), RY(math.atan2(x, z)), RZ(a), T(0, 0, 0.002)))
        lee.append(e)
    for i, (u, v, a) in enumerate([(-0.42, -0.06, 0.7), (-0.56, -0.25, -0.4), (-0.06, 0.3, 1.6), (0.56, 0.12, 2.4), (0.4, 0.26, -1.0)]):
        c0, nrm = on_dome(u, v, -0.006)
        e = blob(f'fleech{i}', lambda X, Y, Z: (X * 0.011 * (1 + Y * 0.3), Y * 0.034, Z * 0.008), 3)
        xform(e, M(SHELL, T(*c0), look(nrm), RX(math.pi / 2), RZ(a)))
        lee.append(e)
    leech = join(lee, 'leeches')
    hard(leech, M_LEECH, lambda g, n: hexmix(0x241a12, 0x4a3420, smooth(-0.3, 0.6, n[:, 1])))
    return join([hide, sh, eye, lid, lim, leech], 'trunk')

# ------------------------------------------------------------------ the neck (pivot hip + [0, 0.5, 0.04])
def build_neck():
    P = [skin_tube('neckt', [(0, -0.06, -0.012), (0, 0.05, 0.0), (0, 0.15, 0.02), (0, 0.205, 0.035)], [0.064, 0.047, 0.041, 0.047], sub=2)]
    for k in range(4):
        P.append(ellipsoid(f'nv{k}', (0, 0.0 + k * 0.045, -0.036 - k * 0.0015 + k * 0.004), (0.011, 0.012, 0.016), look((0, 0.3, -1)), 6))
    # the wattle: a bag of loose skin hanging at the throat
    P.append(blob('wattle', lambda x, y, z: (x * 0.03, 0.07 + y * 0.07 - np.maximum(0, -y) * 0.022, 0.046 + z * 0.02 + np.maximum(0, -y) * 0.016), 10))
    def disp(g, n):
        side = 1 - np.abs(n[:, 2]) * 0.5
        return -smooth(0.55, 0.95, np.sin(g[:, 1] * 125 + nz(g, 40, 31) * 1.5) ** 2) * 0.0035 * side
    return skin_piece(P, 'neck', 0.002, 1300, disp, seed=30, pale_fn=lambda g, n: smooth(0.2, 0.9, n[:, 2]) * 0.7)

# ------------------------------------------------------------------ the skull (head pivot) and jaw
def skR(y):
    return np.where(y > 0.04, np.sqrt(np.maximum(0, 1 - ((y - 0.04) / 0.05) ** 2)), 1.0)
EYES = [(sx * 0.043, 0.05, 0.05, sx) for sx in (-1, 1)]

def cran_fn(x, y, z):
    lo = np.maximum(0, -y)
    brow = np.maximum(0, 1 - np.abs(y - 0.25) * 5) * np.maximum(0, z - 0.3) * np.where(np.abs(x) > 0.15, 1, 0.4)
    X = x * (0.074 + lo * 0.016)
    Y = 0.04 + np.where(y > 0, y * 0.05, y * 0.062) + brow * 0.006
    Z = z * np.where(z > 0, 0.078, 0.07) - lo * 0.012 + brow * 0.01
    return X, Y, Z

def build_skull():
    P = [blob('cran', cran_fn, 20)]
    # temple folds, heavy brow lumps, puffy rings of skin round the sockets, the fold round the dish
    for sx in (-1, 1):
        for k in range(3):
            P.append(skin_tube(f'fold{sx}{k}', [(sx * 0.058, -0.004 - k * 0.012, 0.035 - k * 0.006), (sx * 0.073, -0.01 - k * 0.013, 0.0), (sx * 0.068, -0.016 - k * 0.012, -0.04)], [0.0035, 0.0055, 0.0035], sub=1))
        ex, ey, ez, _ = EYES[0 if sx < 0 else 1]
        ring = []
        for i in range(25):
            a = i / 24 * math.pi * 2
            ring.append((math.cos(a) * 0.021, math.sin(a) * 0.016, 0.004))
        rg = sweep(f'socket{sx}', None, lambda t: [(math.cos(b) * 0.0068, math.sin(b) * 0.0058) for b in np.linspace(0, 2 * math.pi, 10, endpoint=False)], path=ring, up=(0, 0, 1), caps=False)
        xform(rg, M(T(ex, ey, ez), RY(sx * 0.42), RX(-0.08)))
        P.append(rg)
    dr = []
    for i in range(37):
        a = i / 36 * math.pi * 2
        dr.append((math.cos(a) * 0.056, 0.0895 + math.sin(a * 6) * 0.0012, -0.004 + math.sin(a) * 0.056))
    P.append(sweep('dishfold', None, lambda t: [(math.cos(b) * 0.0085, math.sin(b) * 0.0085) for b in np.linspace(0, 2 * math.pi, 10, endpoint=False)], path=dr, up=(0, 1, 0), caps=False))
    hide = join(P, 'skull_skin')
    remesh(hide, 0.0014)
    relax(hide, 0.5, 2)
    displace(hide, lambda g, n: skin_disp(g, n, 40, warts=0.7) - smooth(0.6, 0.95, np.sin(g[:, 1] * 260 + g[:, 2] * 40) ** 2) * 0.0012 * smooth(0.02, 0.05, np.abs(g[:, 0])))
    # the sockets: cut deep, so the eyes sit sunk in the dark
    for ex, ey, ez, sx in EYES:
        boolean(hide, ellipsoid('sock', (ex, ey, ez), (0.0195, 0.0175, 0.0195), M(RY(sx * 0.42)), 10))
    # the dish's bowl cut into the crown (the water sits in it)
    boolean(hide, cyl('dishcut', (0, 0.095, -0.004), 0.05, 0.03, 32))
    relax(hide, 0.2, 1)
    decimate(hide, 2800)
    shade(hide)
    paint(hide, lambda g, n: skin_col(g, n, smooth(0.0, -0.9, n[:, 1]) * 0.6, None, 40), edge=0xb8c4a8)
    give(hide, M_SKIN)

    # the upper beak: hooked horn, dark, streaked, chipped at the hook; nostril pits
    def beak_fn(x, y, z):
        t = (z + 1) / 2; rr = 1 - t * 0.86
        return x * 0.031 * rr, 0.02 + np.where(y > 0, y * 0.023 * (1 - t * 0.55), y * 0.005) - t * t * 0.036, 0.048 + t * 0.087
    beak = blob('beak', beak_fn, 12)
    hook_ = blob('hook', lambda x, y, z: (x * 0.0065 * (1 - (z + 1) / 2 * 0.8), -0.006 + y * 0.009 - (z + 1) / 2 * 0.011, 0.127 + (z + 1) / 2 * 0.013), 8)
    beak = join([beak, hook_], 'beakj')
    remesh(beak, 0.0012); relax(beak, 0.5, 2)
    for sx in (-1, 1):
        boolean(beak, ellipsoid('nos', (sx * 0.0085, 0.04, 0.079), (0.003, 0.0022, 0.006), None, 8))
    decimate(beak, 1000)
    def beak_col(g, n):
        c = hexmix(0x3a3628, 0x625a42, smooth(-0.5, 0.5, nz(g * [3, 1, 0.4], 160, 41)))
        streak = smooth(0.2, 0.6, nz(g * [6, 1, 0.3], 120, 42))
        c = c + (C(0x8a7e5a) - c) * (streak * 0.4)[:, None]
        tip = smooth(0.11, 0.135, g[:, 2])
        c = c + (C(0xa89a72) - c) * (tip * 0.6)[:, None]
        nost = np.zeros(len(g))
        for sx in (-1, 1): nost = np.maximum(nost, smooth(0.006, 0.003, np.hypot((g[:, 0] - sx * 0.0085) / 0.6, g[:, 2] - 0.079)) * smooth(0.03, 0.036, g[:, 1]))
        return c + (C(0x100c08) - c) * nost[:, None]
    beak = hard(beak, M_HORN, beak_col, edge=0x9a8e6a)

    # the gum along the beak's edge and the crowded human teeth hanging from it
    ue = lambda t: (np.sign(t * 2 - 1) * 0.027 * (1 - (1 - abs(t * 2 - 1)) * 0.8), 0.017 - (1 - abs(t * 2 - 1)) ** 2 * 0.03, 0.054 + (1 - abs(t * 2 - 1)) * 0.07)
    gpts = [ue(t) for t in np.linspace(0.02, 0.98, 24)]
    gum = sweep('gum', None, lambda t: [(math.cos(b) * 0.0042, math.sin(b) * 0.0034) for b in np.linspace(0, 2 * math.pi, 8, endpoint=False)], path=[(p[0], p[1] + 0.001, p[2]) for p in gpts], up=(0, 1, 0))
    gum = hard(gum, M_FLESH, lambda g, n: hexmix(0x8a3a40, 0xa85a5a, smooth(-0.5, 0.5, nz(g, 300, 43))))
    teeth = teeth_row('uteeth', lambda t: (lambda p: (p[0], p[1] - 0.001, p[2]))(ue(t)), 19, (0, -1, 0.05), 0.0095, 0.0036, 44, gaps=(5, 13))

    # the dish: bone, a lip all round, stained where the water stands
    dish = lathe('dish', [(0, 0.0), (0.03, 0.002), (0.044, 0.008), (0.05, 0.014), (0.054, 0.0105), (0.0515, 0.0), (0.0, -0.006)], 24, m=T(0, 0.083, -0.004))
    dish = hard(dish, M_BONE, lambda g, n: hexmix(0xa8a080, 0xc8c0a0, smooth(-0.5, 0.5, nz(g, 200, 45))) * (1 - 0.35 * smooth(0.04, 0.0, np.hypot(g[:, 0], g[:, 2] + 0.004)) * smooth(0.5, 1, n[:, 1]))[:, None], edge=0xe8e0c8)

    # the hair: lank wet black hanks from round the dish down the back and sides, hanging off the skull
    rng = random.Random(46)
    hanks = []
    for k in range(40):
        a = k / 40 * math.pi * 2 + rng.uniform(-0.05, 0.05); cs, sn = math.cos(a), math.sin(a)
        front = sn > 0.45
        if front and k % 3: continue
        rz = 0.078 if sn > 0 else 0.07
        L = 0.035 if front else 0.12 + rng.uniform(0, 0.14)                 # lank, long, past the jaw
        pts = []
        for y in (0.093, 0.082, 0.066, 0.048):
            r = float(skR(np.array([y]))[0])
            pts.append((cs * (0.074 * r + 0.0045), y, sn * (rz * r + 0.0045)))
        if not front:
            pts += [(cs * 0.081, 0.048 - L * 0.5, sn * (rz + 0.009)), (cs * 0.083 + rng.uniform(-0.006, 0.006), 0.048 - L, sn * (rz + 0.013))]
        else:
            pts.append((cs * 0.062, 0.03, sn * (rz * 0.82 + 0.012)))
        w0 = rng.uniform(0.006, 0.009)
        h = sweep(f'hank{k}', pts, lambda t, w0=w0: [(a_ * w0 * (1 - 0.75 * t ** 1.5), b_ * 0.0011) for (a_, b_) in rounded_poly(4, 1.0, 0.45, 1, rot=math.pi / 4)], n=8, up=(cs, 0, sn))
        hanks.append(h)
    hair = join(hanks, 'hair')
    hair = hard(hair, M_HAIR, lambda g, n: hexmix(0x060806, 0x1c261a, smooth(-0.6, 0.6, nz(g * [1, 0.2, 1], 300, 47))))
    return join([hide, beak, gum, teeth, dish, hair], 'skull')

def build_jaw():
    def lj(x, y, z):
        t = (z + 1) / 2; rr = 1 - t * 0.8
        return x * 0.0265 * rr, np.where(y < 0, y * 0.015 * (1 - t * 0.5), y * 0.0035) - t * 0.01, 0.0 + t * 0.07
    jaw = blob('ljaw', lj, 12)
    remesh(jaw, 0.0011); relax(jaw, 0.5, 2); decimate(jaw, 1000)
    jaw = hard(jaw, M_HORN, lambda g, n: hexmix(0x3a3628, 0x5a5440, smooth(-0.5, 0.5, nz(g * [3, 1, 0.4], 160, 51))) + (C(0x8a7e5a) - C(0x3a3628)) * (smooth(0.055, 0.07, g[:, 2]) * 0.5)[:, None], edge=0x9a8e6a)
    tongue = blob('tongue', lambda x, y, z: (x * 0.019, -0.001 + y * 0.004 + np.maximum(0, y) * 0.001, 0.03 + z * 0.028), 6)
    tongue = hard(tongue, M_FLESH, lambda g, n: hexmix(0x5a1e22, 0x8a3a3a, smooth(-0.5, 0.5, nz(g, 300, 52))))
    le = lambda t: (np.sign(t * 2 - 1) * 0.0235 * (1 - (1 - abs(t * 2 - 1)) * 0.78), 0.0025 - (1 - abs(t * 2 - 1)) * 0.008, 0.007 + (1 - abs(t * 2 - 1)) * 0.058)
    gpts = [le(t) for t in np.linspace(0.02, 0.98, 20)]
    gum = sweep('lgum', None, lambda t: [(math.cos(b) * 0.0036, math.sin(b) * 0.003) for b in np.linspace(0, 2 * math.pi, 8, endpoint=False)], path=[(p[0], p[1] - 0.0008, p[2]) for p in gpts], up=(0, 1, 0))
    gum = hard(gum, M_FLESH, lambda g, n: hexmix(0x8a3a40, 0xa85a5a, smooth(-0.5, 0.5, nz(g, 300, 53))))
    teeth = teeth_row('lteeth', lambda t: (lambda p: (p[0], p[1] + 0.0008, p[2]))(le(t)), 16, (0, 1, 0.08), 0.0082, 0.0033, 54, gaps=(3, 11))
    return join([jaw, tongue, gum, teeth], 'jaw')

# ------------------------------------------------------------------ the limbs
def claw(name, base, d, L, w):
    def f(x, y, z):
        t = (y + 1) / 2                                    # 0 base, 1 tip
        k = (1 - t) ** 0.8
        return x * w * k, t * L, z * w * 0.8 * k - t * t * L * 0.25
    ob = blob(name, f, 3)
    xform(ob, M(T(*base), look(d)))
    return ob

def claw_col(g, n):
    return hexmix(0x8a7a50, 0xc8b480, smooth(-0.5, 0.5, nz(g, 600, 61)))

def creases(axis_pts, near, width=0.03, freq=260, depth=0.0026):
    """skin bunched in rings where a limb bends: near the listed points along it"""
    def f(g, n):
        d = np.zeros(len(g))
        for q in near:
            dist = np.linalg.norm(g - np.asarray(q), axis=1)
            k = smooth(width, width * 0.3, dist)
            d -= k * smooth(0.5, 0.95, np.sin(dist * freq + nz(g, 60, 3) * 0.8) ** 2) * depth
        return d
    return f

def build_uarm(s):
    P = [skin_tube('ua', [(0, 0.025, 0), (s * 0.012, -0.14, 0.01), (s * 0.03, -0.38, 0.02)], [0.033, 0.023, 0.016, 0.02], sub=2)]
    P.append(ellipsoid('shoulder', (s * 0.004, 0.0, -0.004), (0.036, 0.03, 0.034), None, 8))
    P.append(ellipsoid('elbow', (s * 0.03, -0.38, 0.02), (0.017, 0.017, 0.017), None, 8))   # inside the forearm's cap
    # a flap of loose skin hanging from the back of the upper arm
    flap = sweep('flap', [(s * 0.004, -0.02, -0.02), (s * 0.012, -0.15, -0.034), (s * 0.025, -0.32, -0.024)], lambda t: [(a_ * 0.004, b_ * (0.012 + 0.02 * math.sin(t * math.pi))) for (a_, b_) in rounded_poly(6, 1.0, 0.4, 2)], n=24, up=(0, 0, -1))
    P.append(flap)
    return skin_piece(P, 'uarm' + ('L' if s < 0 else 'R'), 0.0019, 750, creases(None, [(s * 0.03, -0.37, 0.015), (0, 0.0, 0)], 0.045), seed=70 + s, pale_fn=lambda g, n: smooth(0.2, 0.9, n[:, 2]) * 0.5)

def build_farm(s):
    P = [skin_tube('fa', [(0, 0.004, 0), (0, -0.11, 0.03), (0, -0.23, 0.07), (0, -0.34, 0.06), (0, -0.465, 0.02)], [0.019, 0.0145, 0.016, 0.0135, 0.016], sub=2)]
    # the extra joint halfway down: a knuckle of bone under stretched skin
    P.append(ellipsoid('knuckle', (0, -0.23, 0.074), (0.019, 0.022, 0.02), None, 8))
    P.append(ellipsoid('wrist', (0, -0.46, 0.02), (0.014, 0.014, 0.014), None, 8))           # inside the hand's cap
    # the joint is one knob of gristle centred on the pivot (so the bend never opens a seam) with a sleeve of loose
    # skin bunched up over the end of the upper arm
    P.append(ellipsoid('elbowcap', (0, 0, 0), (0.022, 0.022, 0.022), None, 8))
    P.append(skin_tube('sleeve', [(0, 0.034, -0.006), (0, 0.0, 0.002), (0, -0.05, 0.012)], [0.02, 0.025, 0.017], sub=1))
    for k in range(2):
        P.append(skin_tube(f'tend{k}', [((k - 0.5) * 0.012, -0.26, 0.082), ((k - 0.5) * 0.01, -0.35, 0.07), ((k - 0.5) * 0.009, -0.44, 0.032)], [0.004, 0.004, 0.003], sub=1))
    return skin_piece(P, 'farm' + ('L' if s < 0 else 'R'), 0.0016, 750, creases(None, [(0, 0.0, 0.0), (0, -0.23, 0.07), (0, -0.45, 0.02)], 0.035), seed=80 + s, pale_fn=lambda g, n: smooth(0.2, 0.9, -n[:, 2]) * 0.4)

def build_hand(s):
    P = [ellipsoid('palm', (0, -0.036, 0.006), (0.033, 0.044, 0.014), None, 12), ellipsoid('wristcap', (0, 0, 0), (0.018, 0.018, 0.018), None, 8)]
    tips = []
    claws, webs = [], []
    for k in range(4):
        a = (k - 1.5) * 0.24; L = [0.16, 0.19, 0.185, 0.15][k]
        b = (math.sin(a) * 0.022, -0.065, 0.008)
        m1 = (math.sin(a) * (0.022 + L * 0.4), -0.065 - math.cos(a) * L * 0.4, 0.032)
        m2 = (math.sin(a) * (0.022 + L * 0.72), -0.065 - math.cos(a) * L * 0.7, 0.04)
        e = (math.sin(a) * (0.022 + L), -0.065 - math.cos(a) * L * 0.92, 0.055)
        P.append(skin_tube(f'fin{k}', [(b[0] * 0.6, -0.03, 0.006), b, m1, m2, e], [0.009, 0.0088, 0.0076, 0.0068, 0.0052], sub=1))
        for (q, r) in ((m1, 0.0095), (m2, 0.0085)):
            P.append(ellipsoid(f'kn{k}', q, (r, r * 1.1, r), None, 6))
        d = np.subtract(e, m2); d /= np.linalg.norm(d)
        claws.append(claw(f'cl{k}', tuple(np.array(e) - d * 0.004 + np.array([0, 0, 0.003])), d + np.array([0, 0, 0.35]), 0.024, 0.0055))
        tips.append((b, m1, m2))
    hide = skin_piece(P, 'hand' + ('L' if s < 0 else 'R'), 0.0011, 1300, creases(None, [(0, 0.0, 0.0), (0, -0.03, 0.01)], 0.03, 400, 0.0015), seed=90 + s, tips_fn=lambda g, n: smooth(-0.12, -0.25, g[:, 1]))
    # the webs: thin skin between the fingers out to the second knuckle, sagging between
    for k in range(3):
        A0, B0 = tips[k], tips[k + 1]
        rows = []
        for i in range(9):
            t = i / 8
            pa = np.array(A0[0]) + (np.array(A0[2]) - np.array(A0[0])) * t if t < 1 else np.array(A0[2])
            pb = np.array(B0[0]) + (np.array(B0[2]) - np.array(B0[0])) * t if t < 1 else np.array(B0[2])
            row = []
            for j in range(7):
                u = j / 6
                p = pa + (pb - pa) * u
                sag = math.sin(u * math.pi) * (0.02 * t ** 1.5)
                row.append(tuple(p + np.array([0, sag, -0.002])))
            rows.append(row)
        w = grid_mesh(f'web{k}', rows)
        solidify(w, 0.0016, 0.0)
        webs.append(w)
    web = join(webs, 'webs')
    web = hard(web, M_WEB, lambda g, n: hexmix(0x7a8a6a, 0xa8b890, smooth(-0.5, 0.5, nz(g, 200, 92))) + (C(0x6a3a3a) - C(0x7a8a6a)) * (smooth(0.4, 0.7, nz(g, 90, 93)) * 0.25)[:, None])
    cl = hard(join(claws, 'claws'), M_HORN, claw_col)
    return join([hide, web, cl], 'hand' + ('L' if s < 0 else 'R'))

def build_thigh(s):
    P = [skin_tube('th', [(0, 0.035, 0), (s * 0.02, -0.12, 0.012), (s * 0.03, -0.275, 0)], [0.047, 0.04, 0.03, 0.031], sub=2)]
    P.append(ellipsoid('hipk', (s * 0.012, 0.01, -0.01), (0.045, 0.04, 0.042), None, 8))
    return skin_piece(P, 'thigh' + ('L' if s < 0 else 'R'), 0.0021, 700, creases(None, [(s * 0.03, -0.27, 0)], 0.05), seed=100 + s, pale_fn=lambda g, n: smooth(0.3, 0.9, -n[:, 0] * s) * 0.5)

def build_shin(s):
    P = [skin_tube('sh', [(0, 0.012, 0.004), (0, -0.12, -0.016), (0, -0.295, 0)], [0.034, 0.031, 0.019, 0.021], sub=2)]
    P.append(ellipsoid('knee', (0, 0.0, 0.022), (0.026, 0.028, 0.02), None, 8))
    P.append(ellipsoid('ankle', (0, -0.29, 0.0), (0.02, 0.018, 0.02), None, 8))               # inside the foot's cap
    P.append(ellipsoid('kneecap', (0, 0, 0), (0.034, 0.034, 0.034), None, 8))                 # one knob on the pivot
    P += [skin_tube('shtend', [(0, -0.03, 0.026), (0, -0.16, 0.012), (0, -0.27, 0.018)], [0.006, 0.005, 0.005], sub=1)]
    return skin_piece(P, 'shin' + ('L' if s < 0 else 'R'), 0.0019, 700, creases(None, [(0, 0.0, 0.01), (0, -0.285, 0)], 0.04), seed=110 + s)

def build_foot(s):
    P = [blob('sole', lambda x, y, z: (x * 0.044 * (1 + np.maximum(0, z) * 0.3), y * 0.014 + np.maximum(0, y) * 0.004, 0.045 + z * 0.075), 12)]
    P.append(ellipsoid('heel', (0, 0.006, -0.012), (0.032, 0.024, 0.03), None, 8))
    P.append(ellipsoid('anklecap', (0, 0, 0), (0.024, 0.022, 0.024), None, 8))
    P.append(skin_tube('fsleeve', [(0, 0.04, 0.0), (0, 0.004, 0.002)], [0.021, 0.026], sub=1))
    tp, claws = [], []
    for k in range(4):
        a = (k - 1.5) * 0.28
        e = (math.sin(a) * 0.15, -0.006, 0.06 + math.cos(a) * 0.14)
        b = ((k - 1.5) * 0.017, 0, 0.09)
        m = ((k - 1.5) * 0.017 + math.sin(a) * 0.07, 0.004, 0.09 + math.cos(a) * 0.06)
        P.append(skin_tube(f'toe{k}', [((k - 1.5) * 0.012, 0.0, 0.07), b, m, e], [0.011, 0.011, 0.008, 0.006], sub=1))
        P.append(ellipsoid(f'tk{k}', m, (0.0085, 0.008, 0.0085), None, 6))
        d = np.array([math.sin(a), -0.15, math.cos(a)])
        claws.append(claw(f'tc{k}', tuple(np.array(e) + d * 0.002 + np.array([0, 0.002, 0])), d, 0.02, 0.005))
        tp.append((b, m, e))
    hide = skin_piece(P, 'foot' + ('L' if s < 0 else 'R'), 0.0012, 1100, seed=120 + s, tips_fn=lambda g, n: smooth(0.1, 0.18, g[:, 2]) * 0.8)
    webs = []
    for k in range(3):
        A0, B0 = tp[k], tp[k + 1]
        rows = []
        for i in range(8):
            t = i / 7
            pa = np.array(A0[0]) + (np.array(A0[2]) - np.array(A0[0])) * t * 0.85
            pb = np.array(B0[0]) + (np.array(B0[2]) - np.array(B0[0])) * t * 0.85
            rows.append([tuple(pa + (pb - pa) * (j / 6) + np.array([0, 0.001, -math.sin(j / 6 * math.pi) * 0.02 * t])) for j in range(7)])
        w = grid_mesh(f'fweb{k}', rows); solidify(w, 0.0016, 0.0); webs.append(w)
    web = hard(join(webs, 'fwebs'), M_WEB, lambda g, n: hexmix(0x6a7a5a, 0x98a882, smooth(-0.5, 0.5, nz(g, 200, 122))))
    cl = hard(join(claws, 'fclaws'), M_HORN, claw_col)
    return join([hide, web, cl], 'foot' + ('L' if s < 0 else 'R'))

# ------------------------------------------------------------------ build, bake, export
parts = [build_trunk(), build_neck(), build_skull(), build_jaw()]
for s in (-1, 1):
    parts += [build_uarm(s), build_farm(s), build_hand(s), build_thigh(s), build_shin(s), build_foot(s)]
for p in parts:
    p.data.name = p.name
print('[kappa] parts', [(p.name, tris(p)) for p in parts])
finish(parts, 2048, 1024, 'kappa', jpeg=True)
