"""
TRASH BAGS (src/content/furniture/b_industrial.ts, 'trash_bags'): a heap of knotted bin bags on one tile, in the
furniture frame (tile centre at x = z = 0, the floor at y = 0), one mesh 'main'.

Three black bags and a white kitchen bag, slumped into each other: thin plastic stretched over whatever is inside
(a box corner, a bottle, something soft), creased in long radial folds up to the twisted necks, the ears of each
knot flopped over; the white bag's red drawstring cinched and digging in. Charcoal plastic catching the light in
greasy sheens, a grey bloom of dust on the tops, a dark wet leak spreading from under the heap.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)

M_BAG = material('tb_bag', grain=(300, 0.06), ao=(0.03, 0.6), fleck=(160, 0.8, 0.45, 0x8a909a), cav=0.12, surf='plastic', gloss=0.35)
M_WHITE = material('tb_white', grain=(300, 0.06), ao=(0.03, 0.55), fleck=(160, 0.8, 0.3, 0xffffff), cav=0.08, surf='plastic', gloss=0.25)
M_CORD = material('tb_cord', grain=(500, 0.08), ao=(0.01, 0.4), surf='plastic')
M_CARD = material('tb_card', grain=(400, 0.14), ao=(0.01, 0.5), wear=(0.52, 0.6, 0.6), surf='paper')
M_LEAK = material('tb_leak', grain=(200, 0.05), ao=(0.02, 0.3), fleck=(120, 0.7, 0.6, 0x9a9070), surf='liquid', gloss=0.5)

# (x, z, radius, height, lean (x, z), seed, white)
BAGS = [(-0.19, -0.13, 0.27, 0.52, (0.05, 0.08), 1, False),
        (0.17, -0.19, 0.25, 0.47, (-0.1, 0.05), 2, False),
        (0.03, 0.17, 0.24, 0.44, (0.02, -0.12), 3, True),
        (-0.26, 0.22, 0.19, 0.3, (0.15, -0.05), 4, False)]

def bag(x, z, r, h, lean, seed, white):
    rs = np.random.RandomState(seed)
    # the sack: a slumped pear, flat where it sits, drawn in to the neck
    def fn(X, Y, Z):
        t = (Y + 1) / 2                                          # 0 floor .. 1 neck
        squash = 1 + 0.25 * smooth(0.5, 0.0, t)                  # bulging out at the bottom
        neck = 1 - smooth(0.62, 1.0, t) * 0.86
        rr = r * squash * neck
        yy = np.maximum(Y, -0.82) * h * 0.5 + h * 0.5
        return X * rr + lean[0] * t * h * 0.5, yy, Z * rr * 0.92 + lean[1] * t * h * 0.5
    sk = blob(f'sack{seed}', fn, 18)
    xform(sk, T(x, 0, z))
    ntop = np.array([x + lean[0] * h * 0.5, h * 0.98, z + lean[1] * h * 0.5])
    P = [sk]
    # the twisted neck and the two flopped ears of the knot
    P.append(skin_tube(f'neck{seed}', [tuple(ntop - [0, 0.07, 0]), tuple(ntop), tuple(ntop + [0.01, 0.035, 0.005])], [0.03, 0.022, 0.026], sub=1))
    for k, a in ((0, 0.6 + rs.rand()), (1, 3.6 + rs.rand())):
        d = np.array([math.cos(a), 0.0, math.sin(a)])
        P.append(skin_tube(f'ear{seed}{k}', [tuple(ntop + [0, 0.03, 0]), tuple(ntop + d * 0.05 + [0, 0.05, 0]), tuple(ntop + d * 0.1 + [0, 0.0, 0])], [0.018, 0.016, 0.008], sub=1))
    ob = fuse(P, f'bag{seed}', 0.006, None, 2)
    # what is inside pushing out: a box corner, a bottle, soft lumps; long creases running up to the neck
    corners = [np.array([x, 0, z]) + np.array([rs.uniform(-1, 1) * r, rs.uniform(0.15, 0.6) * h, rs.uniform(-1, 1) * r]) for _ in range(4)]
    def disp(g, n):
        t = np.clip(g[:, 1] / h, 0, 1)
        ang = np.arctan2(g[:, 2] - z, g[:, 0] - x)
        folds = np.abs(np.sin(ang * 7 + nz(g, 6, seed, 2) * 3.0)) ** 3 * smooth(0.2, 0.85, t)
        d = -folds * 0.012
        d += -np.abs(nz(g * [1, 0.35, 1], 22, seed + 10, 2)) * 0.008                      # slack wrinkles, along
        d += -np.abs(nz(g, 60, seed + 20)) * 0.0025
        for c in corners:
            dist = np.linalg.norm(g - c, axis=1)
            d += smooth(r * 0.75, 0.0, dist) * 0.03                                        # pushed out from inside
        d += cells(g, 9, seed + 30)[0] * 0.012 * smooth(0.0, 0.3, t)                       # soft lumpy contents
        return d * smooth(0.0, 0.015, g[:, 1])
    displace(ob, disp)
    relax(ob, 0.3, 1)
    decimate(ob, 1800)
    shade(ob)
    cav = cavity(ob, 2)
    def col(g, n):
        if white:
            c = hexmix(0xd8d8d0, 0xf2f2ec, smooth(-0.01, 0.006, -cav))
            c = c + (C(0x9a9888) - c) * (smooth(0.003, 0.012, cav) * 0.6)[:, None]
            c = c + (C(0xb8a888) - c) * (smooth(0.06, 0.0, g[:, 1]) * 0.6)[:, None]          # dirty where it sits
            return c
        c = hexmix(0x2c3036, 0x4a505a, smooth(-0.004, 0.008, -cav))                        # charcoal, sheen on bulges
        c = c + (C(0x17191c) - c) * (smooth(0.002, 0.012, cav) * 0.7)[:, None]             # the creases
        c = c + (C(0x6e7276) - c) * (smooth(0.4, 0.95, n[:, 1]) * smooth(0.1, 0.6, nz(g, 14, seed + 40, 2)) * 0.5)[:, None]  # dust on top
        return c
    paint(ob, col, edge=0x8a929c if not white else 0xffffff)
    give(ob, M_WHITE if white else M_BAG)
    out = [ob]
    if white:
        # the red drawstring cinched round the neck, its two loops tied in a bow
        ring = [tuple(ntop + [math.cos(a) * 0.034, -0.03 + 0.004 * math.sin(a * 3), math.sin(a) * 0.034]) for a in np.linspace(0, math.pi * 2, 25)]
        cd = sweep('cord', None, lambda t: [(math.cos(b) * 0.0045, math.sin(b) * 0.0045) for b in np.linspace(0, 2 * math.pi, 6, endpoint=False)], path=ring, up=(0, 1, 0), caps=True)
        lp = [skin_tube(f'loop{k}', [tuple(ntop + [0.03, -0.03, 0]), tuple(ntop + [0.07, -0.05 - k * 0.02, -0.03 + k * 0.06]), tuple(ntop + [0.05, -0.1, 0.02 + k * 0.01])], [0.0045, 0.0045, 0.004], sub=1) for k in range(2)]
        cord = join([cd] + lp, 'cord')
        shade(cord)
        paint(cord, lambda g, n: hexmix(0xb02a26, 0xd84a3a, smooth(-0.5, 0.5, nz(g, 200, 50))))
        give(cord, M_CORD)
        out.append(cord)
    return out

parts = []
for b in BAGS:
    parts += bag(*b)

# a flattened carton poking out from under the heap
card = box('card', (0.31, 0.012, 0.28), (0.2, 0.008, 0.14), RY(0.5), bevel=0.002)
apply_mods(card)
warp(card, lambda g: g + np.stack([g[:, 0] * 0, np.maximum(0, g[:, 0] - 0.3) * 0.25, g[:, 0] * 0], 1))
shade(card, 0.5)
paint(card, lambda g, n: hexmix(0xa47a48, 0xc49a62, smooth(-0.5, 0.5, nz(g, 60, 60))) * (1 - 0.25 * smooth(0.8, 0.95, np.abs(np.sin(g[:, 2] * 90))))[:, None], edge=0xd8c4a0)
give(card, M_CARD)
parts.append(card)

# the leak: a dark wet stain spreading from under the heap, a thin film on the floor
pts = []
for i in range(40):
    a = i / 40 * math.pi * 2
    rr = 0.2 + 0.08 * math.sin(a * 3 + 1) + 0.05 * math.sin(a * 7)
    pts.append((0.0 + math.cos(a) * rr * 1.1, -0.02 + math.sin(a) * rr))
lk = extrude('leak', [(p[0] + 0.08, p[1] + 0.08) for p in pts], 0.003)
shade(lk)
paint(lk, lambda g, n: hexmix(0x3a3424, 0x5a5034, smooth(-0.5, 0.5, nz(g, 30, 70))))
give(lk, M_LEAK)
parts.append(lk)

main = join(parts, 'main')
main.data.name = 'main'
print('[trash_bags] tris', tris(main))
finish_pixel([main], 'trash_bags', tpm=36, poly=1800, spikes=0.7)
