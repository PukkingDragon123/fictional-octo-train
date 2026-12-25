"""
PLASTIC CHAIR (src/content/furniture/a_kitchen.ts, 'chair_plastic'): the white monobloc patio chair, one moulded
piece, in the furniture frame (tile centre at x = z = 0, floor at y = 0, the seat facing +z), one mesh 'main'.

A dished seat rolling over at the front, a curved back with four slots, arms that sweep down into the front legs,
splayed legs of thick moulded plastic with flared feet. Off-white gone yellow in the sun of some other place, grey
grime in every hollow, scuffs on the arms and the front edge, a ring of dried dirty water in the seat, the feet
black with floor dirt; one back leg has split at the foot and been bound with tape.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)

M_PL = material('cp_plastic', grain=(260, 0.05), ao=(0.03, 0.65), cav=0.08, wear=(0.5, 0.58, 0.35), surf='plastic', gloss=0.2)
M_TAPE = material('cp_tape', grain=(400, 0.1), ao=(0.005, 0.4), surf='cloth')

SEAT_Y = 0.43
def supere(name, c, hs, p=(0.25, 0.6, 0.25), n=14):
    """a rounded slab: a superellipsoid, half sizes hs"""
    sg = lambda v, e: np.sign(v) * np.abs(v) ** e
    return blob(name, lambda x, y, z: (c[0] + sg(x, p[0]) * hs[0], c[1] + sg(y, p[1]) * hs[1], c[2] + sg(z, p[2]) * hs[2]), n)

# the seat: dished, rolling over at the front
seat = supere('seat', (0, SEAT_Y, 0.02), (0.235, 0.022, 0.215))
def seat_w(g):
    u = np.clip(g[:, 0] / 0.235, -1, 1); v = np.clip((g[:, 2] - 0.02) / 0.215, -1, 1)
    y = g[:, 1] - 0.022 * (1 - u * u) * (1 - v * v) - smooth(0.6, 1.0, v) * 0.035 * (1 - 0.4 * u * u)
    return np.stack([g[:, 0], y, g[:, 2]], 1)
warp(seat, seat_w)

# the back: a curved shell leaning back, wrapping round toward the arms
back = supere('back', (0, 0, 0), (0.225, 0.19, 0.016), (0.3, 0.3, 0.6))
warp(back, lambda g: np.stack([g[:, 0], g[:, 1], g[:, 2] + 0.07 * (g[:, 0] / 0.225) ** 2], 1))
xform(back, M(T(0, SEAT_Y + 0.21, -0.2), RX(-0.2)))
# a roll along its top edge
roll = skin_tube('roll', [(-0.225, 0.0, 0.07), (-0.12, 0.0, 0.02), (0, 0.0, 0.0), (0.12, 0.0, 0.02), (0.225, 0.0, 0.07)], [0.02, 0.02, 0.02, 0.02, 0.02], sub=1)
xform(roll, M(T(0, SEAT_Y + 0.21, -0.2), RX(-0.2), T(0, 0.19, 0)))

P = [seat, back, roll]
# arms: from the back's sides, forward, then down into the front legs
for s in (-1, 1):
    P.append(skin_tube(f'arm{s}', [(s * 0.215, SEAT_Y + 0.25, -0.17), (s * 0.235, SEAT_Y + 0.2, -0.05), (s * 0.235, SEAT_Y + 0.19, 0.1), (s * 0.228, SEAT_Y + 0.12, 0.2), (s * 0.222, SEAT_Y - 0.02, 0.2)], [0.02, 0.022, 0.022, 0.02, 0.022], sub=1))
    # the legs: thick, splayed, flaring at the foot
    for zf, zb in ((0.19, 0.27), (-0.17, -0.26)):
        P.append(skin_tube(f'leg{s}{zf}', [(s * 0.215, SEAT_Y - 0.01, zf), (s * 0.235, SEAT_Y * 0.5, (zf + zb) / 2), (s * 0.255, 0.015, zb)], [0.026, 0.021, 0.024], sub=1))
        P.append(ellipsoid(f'foot{s}{zf}', (s * 0.256, 0.012, zb), (0.03, 0.012, 0.032), None, 8))
    # the stiffening rib under the seat edge
    P.append(skin_tube(f'rib{s}', [(s * 0.215, SEAT_Y - 0.02, 0.17), (s * 0.22, SEAT_Y - 0.03, 0.0), (s * 0.215, SEAT_Y - 0.02, -0.16)], [0.012, 0.014, 0.012], sub=1))
ob = fuse(P, 'chair', 0.0045, None, 2)

# the slots in the back and the drain hole in the seat
cutters = []
for i, x in enumerate((-0.105, -0.035, 0.035, 0.105)):
    c = supere(f'slot{i}', (0, 0, 0), (0.012, 0.075, 0.08), (0.3, 0.25, 1.0), 8)
    xform(c, M(T(0, SEAT_Y + 0.23, -0.2), RX(-0.2), T(x, 0, 0.06 * (x / 0.225) ** 2)))
    cutters.append(c)
dh = cyl('drain', (0, SEAT_Y, 0.03), 0.009, 0.1, 12)
cutters.append(dh)
cut_all = join(cutters, 'cutters')
boolean(ob, cut_all)
relax(ob, 0.2, 1)
decimate(ob, 4200)
# close any pinholes the boolean and the cut-down left, so the shell stays one-sided (closed)
bm = bmesh.new(); bm.from_mesh(ob.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
nb = [e for e in bm.edges if e.is_boundary]
if nb: bmesh.ops.holes_fill(bm, edges=nb, sides=0)
left = [e for e in bm.edges if e.is_boundary]
if left:   # a sliver the fill cannot close: drop the faces round it and fill again
    bmesh.ops.delete(bm, geom=list({f for e in left for f in e.link_faces}), context='FACES')
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
print('[chair_plastic] open edges:', len(nb), len(left), len([e for e in bm.edges if e.is_boundary]))
bm.to_mesh(ob.data); bm.free(); recalc(ob)
shade(ob, 0.9)

cav = cavity(ob, 2)
def col(g, n):
    c = hexmix(0xe6e0d0, 0xf4f1e8, smooth(-0.5, 0.5, nz(g, 6, 1, 2)))
    c = c + (C(0xdcd0a8) - c) * (smooth(0.0, 0.6, nz(g, 3, 2, 2)) * 0.6)[:, None]                 # yellowed
    c = c + (C(0x8a8478) - c) * (smooth(0.0015, 0.008, cav) * 0.75)[:, None]                       # grime in the hollows
    c = c + (C(0xa09a8c) - c) * (smooth(0.75, 0.9, nz(g * [3, 1, 1], 30, 3)) * 0.6)[:, None]       # scuffs
    # the dried ring of dirty water in the dish of the seat
    r = np.hypot(g[:, 0] / 0.15, (g[:, 2] - 0.0) / 0.13)
    ring = smooth(0.08, 0.0, np.abs(r - 0.85 - nz(g, 20, 4) * 0.08)) * smooth(SEAT_Y - 0.03, SEAT_Y, g[:, 1]) * smooth(SEAT_Y + 0.05, SEAT_Y + 0.02, g[:, 1]) * smooth(0.6, 0.9, n[:, 1])
    c = c + (C(0x9a8a6a) - c) * (ring * 0.7)[:, None]
    c = c + (C(0x6a645a) - c) * (smooth(0.05, 0.0, g[:, 1]) * 0.8)[:, None]                        # floor dirt on the feet
    return c
paint(ob, col, edge=0xfffcf4)
give(ob, M_PL)

# the split back foot, bound with grey tape
tp = cyl('tape', (0.252, 0.05, -0.258), 0.03, 0.05, 14, m=M(RX(0.25), RZ(-0.1)))
warp(tp, lambda g: g + np.stack([nz(g, 80, 9) * 0.002, g[:, 0] * 0, nz(g, 80, 10) * 0.002], 1))
shade(tp)
paint(tp, lambda g, n: hexmix(0x8a8c88, 0xaaaca6, smooth(-0.5, 0.5, nz(g, 200, 11))), edge=0xc8cac4)
give(tp, M_TAPE)

main = join([ob, tp], 'main')
main.data.name = 'main'
print('[chair_plastic] tris', tris(main))
finish_pixel([main], 'chair_plastic', tpm=36, poly=1200, spikes=0.75)
