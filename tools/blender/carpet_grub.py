"""
THE CARPET GRUB (src/creatures/species/carpet_grub.ts): 'skin', the whole larva in the kit rig's body frame at the
rest pose (y up, head to +z; segments s0..s6 at z -0.2 .. 0.172, y 0.045; the head capsule at z 0.217), skinned to
the bones by src/creatures/kit/blSkin.ts; and 'silk', the sheath it spins to sleep in, which rides the 'silk' bone
(scaled to nothing while it is awake).

A fat larva as long as a forearm, its seven segments bulging between deep wet creases. Its back has grown the carpet
it eats: a real pile of mustard and brown loops standing out of the skin in rows, matted, with bald sore patches
where the pile has come away over pale wet hide, and down the middle a carpet seam, the binding tape and a line of
rusted staples grown in. Underneath it is cream and translucent, wrinkled, the gut showing dark through it; stubby
prolegs ring with tiny black hooks; the head capsule is hard glossy brown with a pair of working mandibles and pale
blind eye-spots, and a stub of silk hangs from the spinneret.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)

M_SKIN = material('cg_skin', grain=(240, 0.12), ao=(0.01, 0.65), fleck=(220, 0.8, 0.3, 0xfff4e0), cav=0.08, surf='organic')
M_PILE = material('cg_pile', grain=(700, 0.22), ao=(0.006, 0.7), cav=0.1, surf='cloth')
M_CHIT = material('cg_chitin', grain=(400, 0.06), ao=(0.004, 0.5), fleck=(300, 0.8, 0.5, 0xd8b890), cav=0.15, surf='organic', gloss=0.3)
M_METAL = material('cg_staple', grain=(500, 0.1), ao=(0.002, 0.4), surf='rust')
M_SILK = material('cg_silk', grain=(600, 0.12), ao=(0.01, 0.4), surf='cloth')

SEG = 7
SZ = [-0.2 + 0.062 * i for i in range(SEG)]
Y0 = 0.045
HEAD = np.array([0, 0.049, 0.217])
def rad(i):
    return 0.034 + math.sin(min(1, (i + 0.6) / (SEG - 0.4)) * math.pi) * 0.022

def rz(z):
    """body radius along z, pinched at each joint"""
    out = np.zeros_like(z)
    for i in range(SEG):
        d = (z - SZ[i]) / 0.034
        out = np.maximum(out, rad(i) * np.sqrt(np.clip(1 - d * d * 0.55, 0, 1)) * (0.86 + 0.14 * np.cos(np.clip(d, -1, 1) * math.pi * 0.5)))
    return out

# ------------------------------------------------------------------ the body: one fused surface
def build_body():
    P = []
    for i in range(SEG):
        r = rad(i) * (1 + (0.06 if i == 3 else 0) - (0.05 if i == 5 else 0))          # one fatter, one shrunk: uneven
        P.append(ellipsoid(f'seg{i}', (0, Y0 + 0.002, SZ[i] + 0.002), (r * 1.04, r * 0.9, 0.043), None, 12))
        # prolegs: stubby, each ending in a crown of hooks (the hooks are painted dark on the bulb)
        if 0 < i < SEG - 1:
            for k in (1, -1):
                P.append(skin_tube(f'leg{i}{k}', [(k * r * 0.5, Y0 - r * 0.55, SZ[i]), (k * r * 0.7, Y0 - r * 0.85, SZ[i] + 0.003), (k * r * 0.76, Y0 - r * 1.02, SZ[i] + 0.004)], [0.0095, 0.0075, 0.0065], sub=1))
    # the tail: a blunt anal plate
    P.append(ellipsoid('tail', (0, Y0 - 0.004, -0.236), (0.026, 0.022, 0.02), None, 8))
    ob = fuse(P, 'body', 0.0028, None, 2)
    # flatten the belly onto the floor
    warp(ob, lambda g: np.stack([g[:, 0], np.maximum(g[:, 1], -0.004 + 0.3 * (g[:, 1] + 0.004)), g[:, 2]], 1))
    def disp(g, n):
        top = smooth(-0.1, 0.5, n[:, 1])
        # the creases between segments, deep and wet
        d = np.zeros(len(g))
        for i in range(SEG - 1):
            zc = (SZ[i] + SZ[i + 1]) / 2
            d -= smooth(0.008, 0.0, np.abs(g[:, 2] - zc - nz(g, 40, i) * 0.002)) * 0.004
        # fine wrinkles running round the body underneath
        d -= np.abs(np.sin(g[:, 2] * 520 + nz(g, 50, 9) * 2)) * 0.0008 * (1 - top)
        # bald sores on the back
        s1, _ = cells(g, 26, 11)
        d -= smooth(0.12, 0.0, s1) * 0.0018 * top
        return d
    displace(ob, disp)
    relax(ob, 0.2, 1)
    decimate(ob, 3600)
    shade(ob)
    return ob

def sore(g):
    s1, _ = cells(g, 26, 11)
    return smooth(0.16, 0.06, s1) * smooth(0.1, 0.6, (g[:, 1] - Y0) / 0.05 + 0.5)

VARS = {'skin': (0x8a8054, 0xa49a6c, 0x4e4430, 0x4a3e2a, 0x5a4c34, 0xa49a6a, 0xbcb282),
        'skinB': (0x7a5a3e, 0x94704c, 0x3e2a1c, 0x3a2618, 0x4a3220, 0x8a6a4a, 0xa4825c),
        'skinC': (0x3e5a8a, 0x56709e, 0x22304e, 0x1e2a44, 0x2a3858, 0x5a76a8, 0x7a92c0)}
PAL = VARS['skin']

def body_col(g, n):
    top = smooth(-0.2, 0.5, n[:, 1])
    c = hexmix(0xccc4b0, 0xe6e0d0, smooth(-0.5, 0.5, nz(g, 50, 21, 2)))                            # cream belly
    gut = smooth(0.03, 0.0, np.abs(g[:, 0])) * smooth(0.2, -0.6, n[:, 1])
    c = c + (C(0x6a5a3a) - c) * (gut * 0.5)[:, None]                                                 # the gut through it
    # the back: the lobby carpet grown into skin: mustard pile, brown bands of loops, damp stains
    back = hexmix(PAL[0], PAL[1], smooth(-0.5, 0.5, nz(g, 30, 22, 2)))
    band = smooth(0.55, 0.8, np.abs(np.sin((g[:, 2] + np.abs(g[:, 0]) * 0.8) * 130)))
    back = back + (C(PAL[2]) - back) * (band * 0.8)[:, None]
    back = back + (C(0x3e3626) - back) * (smooth(0.3, 0.6, nz(g, 20, 24, 2)) * 0.5)[:, None]
    c = c + (back - c) * top[:, None]
    for i in range(SEG - 1):
        zc = (SZ[i] + SZ[i + 1]) / 2
        cr = smooth(0.007, 0.0, np.abs(g[:, 2] - zc))
        c = c + (C(0x3a2614) - c) * (cr * 0.7)[:, None]                                              # the creases dark
    so = sore(g)
    c = c + (hexmix(0xd89a8a, 0xf0c8b0, smooth(-0.5, 0.5, nz(g, 200, 23))) - c) * (so * 0.9)[:, None]
    hooks = smooth(0.012, 0.004, (g[:, 1] + 0.004)) * smooth(0.02, 0.03, np.abs(g[:, 0]))
    c = c + (C(0x241a12) - c) * (hooks * 0.85)[:, None]                                              # the proleg hooks
    return c

# ------------------------------------------------------------------ the carpet pile: rows of loops standing out of the back
def build_pile(body):
    bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
    loops = []
    rs = np.random.RandomState(5)
    tries = 0
    while len(loops) < 150 and tries < 4000:
        tries += 1
        z = rs.uniform(-0.21, 0.175)
        r = float(rz(np.array([z]))[0])
        a = rs.uniform(-1.0, 1.0)
        x, y = math.sin(a) * r * 1.3, Y0 + math.cos(a) * r * 1.3 + 0.03
        hit = bvh.ray_cast(V(x, y, z), V(-math.sin(a), -math.cos(a), 0))
        if hit[0] is None: continue
        p = np.array([hit[0].x, hit[0].z, -hit[0].y])
        if sore(p[None])[0] > 0.25 or abs(p[0]) < 0.008: continue                     # bald at the sores and the seam
        nrm = np.array([hit[1].x, hit[1].z, -hit[1].y])
        # a tuft: three loops of yarn standing out of the skin
        for j in range(3):
            ang = rs.uniform(0, math.pi)
            tl = np.cross(nrm, [math.cos(ang), 0, math.sin(ang)]); tl /= max(1e-6, np.linalg.norm(tl))
            h = 0.01 + rs.rand() * 0.008
            base = p - nrm * 0.0015 + rs.uniform(-0.002, 0.002, 3) * [1, 0, 1]
            lean = rs.uniform(-0.3, 0.3, 3) * h
            pts = [tuple(base - tl * 0.0025), tuple(base + nrm * h * 0.9 - tl * 0.0016 + lean), tuple(base + nrm * h * 0.9 + tl * 0.0016 + lean), tuple(base + tl * 0.0025)]
            loops.append((pts, rs.rand(), p))
    print('[carpet_grub] loops', len(loops))
    objs = []
    for k, (pts, rnd, p) in enumerate(loops):
        objs.append(sweep(f'lp{k}', None, lambda t: [(math.cos(b) * 0.0021, math.sin(b) * 0.0021) for b in (0, 2.1, 4.2)], path=pts, up=(0, 1, 0), caps=True))
    pile = join(objs, 'pile')
    shade(pile)
    def col(g, n):
        # mustard pile with brown loop rows, the lobby carpet; matted dark near the creases
        row = (np.floor(g[:, 2] / 0.0085) % 4 == 0) | (np.floor((np.arctan2(g[:, 0], g[:, 1] - Y0) + 2) / 0.17) % 5 == 0)
        c = np.where(row[:, None], hexmix(PAL[3], PAL[4], smooth(-0.5, 0.5, nz(g, 300, 31))), hexmix(PAL[5], PAL[6], smooth(-0.5, 0.5, nz(g, 300, 32))))
        st = smooth(0.25, 0.6, nz(g, 25, 33, 2))
        return c + (C(0x5a4220) - c) * (st * 0.5)[:, None]
    paint(pile, col, edge=0xe8d090)
    give(pile, M_PILE)
    return pile

# ------------------------------------------------------------------ the seam: binding tape and staples grown into the back
def build_seam(body):
    bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
    path = []
    for z in np.linspace(-0.2, 0.17, 30):
        hit = bvh.ray_cast(V(0, 0.2, z), V(0, -1, 0))
        if hit[0] is not None: path.append((0.0, 0.2 - hit[3] + 0.0006, z))
    tape = sweep('tape', None, lambda t: [(-0.006, -0.0008), (0.006, -0.0008), (0.006, 0.0008), (-0.006, 0.0008)], path=path, up=(0, 1, 0))
    shade(tape, 0.5)
    paint(tape, lambda g, n: hexmix(0x4a3a28, 0x6a5438, smooth(-0.5, 0.5, nz(g, 200, 41))), edge=0x8a7050)
    give(tape, M_PILE)
    st = []
    for k, (x, y, z) in enumerate(path[1:-1:3]):
        a = box(f'st{k}', (0, y + 0.0012, z), (0.011, 0.0012, 0.0014))
        for s in (-1, 1): st.append(box(f'sl{k}{s}', (s * 0.0052, y - 0.0004, z), (0.0012, 0.004, 0.0014)))
        st.append(a)
    staples = join(st, 'staples')
    recalc(staples); shade(staples, 0.5)
    paint(staples, lambda g, n: hexmix(0x6a4a30, 0x9a9a92, smooth(-0.3, 0.6, nz(g, 400, 42))), edge=0xd0d0c8)
    give(staples, M_METAL)
    return [tape, staples]

# ------------------------------------------------------------------ the head: chitin capsule, mandibles, eye-spots, silk stub
def build_head():
    cap = blob('capsule', lambda x, y, z: (x * 0.034, y * 0.03 + np.maximum(0, -z) * 0.0, z * 0.03), 14)
    xform(cap, T(*HEAD))
    # the frons: a shield ridge down the face
    ridge = skin_tube('frons', [tuple(HEAD + [0, 0.026, -0.01]), tuple(HEAD + [0, 0.022, 0.018]), tuple(HEAD + [0, 0.004, 0.03])], [0.007, 0.006, 0.004], sub=1)
    head = fuse([cap, ridge], 'head', 0.0018, 900, 1)
    displace(head, lambda g, n: -smooth(0.002, 0.0, np.abs(g[:, 0])) * 0.0012 + nz(g, 300, 51) * 0.0003)
    shade(head)
    def hcol(g, n):
        c = hexmix(0x4a2e18, 0x7a5430, smooth(-0.2, 0.8, n[:, 1]))
        c = c + (C(0x2a180c) - c) * (smooth(0.003, 0.0, np.abs(g[:, 0])) * 0.6)[:, None]
        return c
    paint(head, hcol, edge=0xc8a070)
    give(head, M_CHIT)
    parts = [head]
    for k in (1, -1):
        J = np.array([k * 0.012, 0.037, 0.239])
        m = skin_tube(f'mand{k}', [tuple(J), tuple(J + [k * 0.003, -0.002, 0.011]), tuple(J + [-k * 0.006, -0.004, 0.02])], [0.0055, 0.0042, 0.001], sub=1)
        shade(m)
        paint(m, lambda g, n: hexmix(0x1e140c, 0x5a3a20, smooth(0.245, 0.23, g[:, 2])), edge=0xb08860)
        give(m, M_CHIT)
        e = ellipsoid(f'espot{k}', tuple(HEAD + [k * 0.026, 0.01, 0.008]), (0.0042, 0.0042, 0.0042), None, 5)
        shade(e)
        paint(e, lambda g, n: hexmix(0xc8c4b0, 0xe8e4d4, smooth(-0.5, 0.5, n[:, 1])))
        give(e, M_CHIT)
        parts += [m, e]
    stub = skin_tube('stub', [tuple(HEAD + [0, -0.018, 0.018]), tuple(HEAD + [0.002, -0.03, 0.021]), tuple(HEAD + [-0.001, -0.043, 0.016])], [0.0028, 0.0018, 0.0008], sub=1)
    shade(stub)
    paint(stub, lambda g, n: C(0xf0ead8, len(g)))
    give(stub, M_SILK)
    parts.append(stub)
    return parts

# ------------------------------------------------------------------ the silk sheath (its own part, on the silk bone)
def build_silk():
    ring = []
    for i in range(23):
        a = -math.pi * 0.95 + (i / 22) * math.pi * 1.9
        ring.append((math.cos(a) * 0.12, 0.05, math.sin(a) * 0.11 + 0.01))
    P = [sweep('sheath', None, lambda t: [(math.cos(b) * (0.06 + 0.008 * math.sin(t * 11)), math.sin(b) * 0.055 + 0.012) for b in np.linspace(0, 2 * math.pi, 18, endpoint=False)], path=ring, up=(0, 1, 0))]
    sh = fuse(P, 'silk', 0.004, 1600, 1)
    displace(sh, lambda g, n: np.abs(nz(g * [1, 3, 1], 90, 61, 2)) * -0.004 + nz(g, 40, 62) * 0.003)
    shade(sh)
    def col(g, n):
        th = smooth(0.7, 0.95, np.abs(np.sin(g[:, 0] * 300 + g[:, 2] * 240 + nz(g, 30, 63) * 3)))
        c = hexmix(0xe4dcc8, 0xf8f4e8, smooth(-0.5, 0.5, nz(g, 60, 64)))
        return c + (C(0xc8bca0) - c) * (th * 0.4)[:, None]
    paint(sh, col, edge=0xffffff)
    give(sh, M_SILK)
    return sh

# three coats, as the code-built kit paints them: the lobby's mustard, a brown, and the blue office carpet
skins = []
for nm, pal in VARS.items():
    PAL = pal
    body = build_body()
    paint(body, body_col, edge=0xf0e0c0)
    give(body, M_SKIN)
    pile = build_pile(body)
    seam = build_seam(body)
    head = build_head()
    sk = join([body, pile] + seam + head, nm)
    sk.data.name = nm
    skins.append(sk)
skin = skins[0]
silk = build_silk()
silk.data.name = 'silk'
print('[carpet_grub] tris', tris(skin), tris(silk))
finish_pixel(skins + [silk], 'carpet_grub', tpm=56, poly=7400, polys={'silk': 260}, max_size=384, spikes=0.7)
