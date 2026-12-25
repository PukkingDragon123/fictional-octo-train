"""
THE PARTITION HERMIT'S SHELL (src/creatures/species/hermit.ts): the cubicle that grew onto an office worker's back,
in the HumanRig chest bone's frame (the back faces -z), two meshes: 'shell' (the two roof panels in a ridge along
the spine, the panel laid across the hips, the nameplate, coat hook and lanyard, the flesh it has grown into) and
'side' (a short panel on the right, which one of the three hermits has lost). The body under it is the HumanRig.

Real partition panels: thick fabric-wrapped board bent where it was forced round a back, an aluminium channel trim
round every edge, dented and pulled loose at one corner; blue-grey basket-weave fabric faded pale in the middle,
coffee rings, pin holes, memos still pinned on curling up at the corners. Where board meets back the skin has
grown up over the trim in raw pink welts, ridged like scar, wet and dark in the cracks, surgical staples puckering
it, sinews stretched from the back into the underside of the boards.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)
M_FAB = material('hm_fabric', grain=(500, 0.08), ao=(0.012, 0.65), cav=0.06, surf='cloth', weave=(0.004, 0.18))
M_TRIM = material('hm_trim', grain=(500, 0.06), ao=(0.006, 0.55), wear=(0.5, 0.56, 0.5), surf='steel', gloss=0.5)
M_PAPER = material('hm_paper', grain=(500, 0.06), ao=(0.006, 0.6), cav=0.1, surf='paper')
M_FLESH = material('hm_flesh', grain=(300, 0.1), ao=(0.008, 0.7), fleck=(300, 0.76, 0.6, 0xffe8e0), cav=0.12, surf='wet', gloss=0.6)
M_PIN = material('hm_pin', grain=(600, 0.04), ao=(0.003, 0.4), surf='plastic', gloss=0.6)

def fab_col(g, n, seed, w=0.3, h=0.5):
    # basket weave of blue-grey, faded toward the middle of each panel (done in panel space before placing)
    c = hexmix(0x34405a, 0x56688a, smooth(-0.6, 0.6, nz(g, 30, seed, 2)))
    c = c + (C(0x8a98ac) - c) * (smooth(0.35, 0.0, np.hypot(g[:, 0] / w, (g[:, 1] - h * 0.1) / h)) * 0.35)[:, None]
    # water damage: a brown tide-marked bloom
    wd = nz(g, 9, seed + 9) * 0.5 + 0.5
    c = c + (hexmix(0x6a5034, 0x8a6a44, smooth(0.6, 0.75, wd)) - c) * (smooth(0.62, 0.7, wd) * 0.55)[:, None]
    c = c * (1 - 0.35 * smooth(0.012, 0.0, np.abs(wd - 0.66)))[:, None]
    # torn back to the yellow board core at the edges
    edge = np.minimum(w / 2 - np.abs(g[:, 0]), h / 2 + h / 6 - np.abs(g[:, 1] - h / 6))
    torn = smooth(0.045, 0.02, edge + nz(g, 25, seed + 10) * 0.03) * (n[:, 2] < 0.2)
    c = c + (hexmix(0xb89a5a, 0xd8c080, smooth(-0.5, 0.5, nz(g, 200, seed + 11))) - c) * torn[:, None]
    for (cx, cy, r) in ((0.05, -0.1, 0.03), (-0.08, 0.15, 0.022)):
        d = np.hypot(g[:, 0] - cx, g[:, 1] - cy)
        c = c + (C(0x6a4a2a) - c) * (smooth(0.004, 0.0, np.abs(d - r)) * 0.6 * (n[:, 2] < -0.3))[:, None]
    ph = smooth(0.93, 0.98, nz(g, 260, seed + 1) * 0.5 + 0.5)
    c = c * (1 - 0.6 * ph)[:, None]
    lint = smooth(0.6, 0.9, nz(g, 18, seed + 2) * 0.5 + 0.5)
    return c + (C(0x8a8a88) - c) * (lint * 0.3)[:, None]

def panel(name, w, h, bend, seed, loose=False):
    """a partition panel in its own frame (width x, height y bent about x in three facets, face -z after placing),
    with its trim and whatever is still pinned to it"""
    P = []
    for i in range(3):
        y0 = (i - 1) * (h / 3) + h / 6
        f = box(f'{name}f{i}', (0, 0, 0), (w, h / 3 + 0.006, 0.042), None, 0.012, 3)
        subdiv_edges(f, 3)
        xform(f, M(T(0, y0, -abs(i - 1) * bend * 0.5 * h / 0.6), RX((i - 1) * bend)))
        P.append(f)
    fab = join(P, name + 'fab')
    displace(fab, lambda g, n: nz(g, 60, seed, 2) * 0.0025 + (np.abs(np.sin(g[:, 0] * 900)) > 0.7) * 0.0004)
    decimate(fab, int(2600 * w * h / 0.21))
    shade(fab, 0.9)
    paint(fab, lambda g, n: fab_col(g, n, seed, w, h))
    give(fab, M_FAB)
    T_ = []
    for i in range(3):
        y0 = (i - 1) * (h / 3) + h / 6
        for sx in (-1, 1):
            tr = box(f'{name}t{i}{sx}', (sx * (w / 2 + 0.008), 0, 0), (0.016, h / 3 + 0.006, 0.05), None, 0.004, 2)
            xform(tr, M(T(0, y0, -abs(i - 1) * bend * 0.5 * h / 0.6), RX((i - 1) * bend)))
            T_.append(tr)
    for sy, i in ((1, 2), (-1, 0)):
        y0 = (i - 1) * (h / 3) + h / 6
        tr = box(f'{name}tt{sy}', (0, sy * (h / 6 + 0.008), 0), (w + 0.032, 0.016, 0.05), None, 0.004, 2)
        if loose and sy > 0: xform(tr, M(T(w / 2, 0, 0), RZ(-0.18), T(-w / 2, 0, 0.0)))   # pulled loose at one corner
        xform(tr, M(T(0, y0, -abs(i - 1) * bend * 0.5 * h / 0.6), RX((i - 1) * bend)))
        T_.append(tr)
    trim = join(T_, name + 'trim')
    displace(trim, lambda g, n: smooth(0.7, 0.9, nz(g, 20, seed + 5) * 0.5 + 0.5) * -0.004)       # dents
    decimate(trim, 900)
    shade(trim, 0.7)
    paint(trim, lambda g, n: hexmix(0x9aa0a8, 0xc8ccd2, smooth(-0.5, 0.5, nz(g, 100, seed + 6))) * (1 - 0.3 * smooth(0.6, 0.9, nz(g, 50, seed + 7) * 0.5 + 0.5))[:, None], edge=0xe8ecf0)
    give(trim, M_TRIM)
    out = [fab, trim]
    rnd = np.random.RandomState(seed)
    for k in range(5 if w * h > 0.1 else 2):
        if rnd.uniform() > 0.85: continue
        mx, my = rnd.uniform(-0.32, 0.32) * w, rnd.uniform(-0.25, 0.4) * h
        mw, mh = rnd.uniform(0.08, 0.12), rnd.uniform(0.09, 0.13)
        if k == 3: mw = mh = 0.06
        rows = []
        for j in range(5):
            row = []
            for i2 in range(5):
                u, v = (i2 / 4 - 0.5) * mw, (j / 4 - 0.5) * mh
                curl = 0.012 * (max(0, (j / 4 - 0.6)) * 2.5) ** 2 + 0.008 * (max(0, abs(i2 / 4 - 0.5) - 0.3) * 5) ** 2 * (j < 2)
                row.append((mx + u, my + v, -0.024 - curl))
            rows.append(row)
        memo = grid_mesh(f'{name}memo{k}', rows)
        solidify(memo, 0.0012)
        shade(memo, 1.0)
        pc = 0xf0e070 if k == 3 else 0xf4f0e4
        paint(memo, lambda g, n, mx=mx, my=my, mh=mh, pc=pc: (C(pc, len(g)) * (1 - 0.3 * (np.mod(g[:, 1] - my, mh / 7) < 0.0025) * (np.abs(g[:, 0] - mx) < mh * 0.35))[:, None]) * (1 - 0.2 * smooth(0.0, mh, np.abs(g[:, 1] - my) * 2))[:, None] * (1 - 0.25 * smooth(0.5, 0.8, nz(g, 80, 30) * 0.5 + 0.5))[:, None])
        give(memo, M_PAPER)
        pin = cyl(f'{name}pin{k}', (mx, my + mh * 0.4, -0.03), 0.005, 0.01, 10, RX(math.pi / 2), 0.002)
        paint(pin, lambda g, n: C([0xc82020, 0x2a6ac8, 0xe8c020][k % 3], len(g)))
        give(pin, M_PIN)
        # the memo and pin are on the bent board: follow its facet
        for o in (memo, pin):
            i = 2 if my > h / 6 else (0 if my < -h / 6 else 1)
            xform(o, M(T(0, 0, -abs(i - 1) * bend * 0.5 * h / 0.6), T(0, (i - 1) * 0.0, 0), T(0, my, 0), RX((i - 1) * bend), T(0, -my, 0)))
        out += [memo, pin]
    pnl = join(out, name)
    return pnl

def place(ob, m):
    xform(ob, m)
    return ob

shell_parts = []
# the roof: two panels in a shallow ridge along the spine, a third across the hips
shell_parts.append(place(panel('roofL', 0.34, 0.62, 0.12, 11), M(T(0.13, 0.02, -0.17), RZ(-0.55), RY(math.pi))))
shell_parts.append(place(panel('roofR', 0.34, 0.62, 0.12, 12, loose=True), M(T(-0.13, 0.02, -0.17), RZ(0.55), RY(math.pi))))
shell_parts.append(place(panel('hips', 0.42, 0.28, 0.05, 13), M(T(0, -0.32, -0.13), RX(-0.9), RY(math.pi))))
# a nameplate on the ridge, a coat hook, a lanyard caught on the edge with its badge
np_ = box('nameplate', (0, 0.22, -0.285), (0.15, 0.036, 0.012), None, 0.003, 2)
paint(np_, lambda g, n: np.where((np.abs(g[:, 0]) < 0.058)[:, None] & (np.abs(g[:, 1] - 0.22) < 0.01)[:, None] & (g[:, 2] < -0.29)[:, None], C(0xc8b880, len(g)), C(0x2a2a2e, len(g))), edge=0x8a8a90)
give(np_, M_TRIM)
hook = skin_tube('hook', [(0.02, -0.08, -0.27), (0.02, -0.03, -0.3), (0.02, -0.01, -0.33), (0.02, -0.025, -0.345)], [0.006, 0.006, 0.006, 0.006], 1)
shade(hook); paint(hook, lambda g, n: C(0xb8bcc4, len(g)), edge=0xffffff); give(hook, M_TRIM)
lan = skin_tube('lanyard', [(0.2, 0.18, -0.24), (0.24, 0.08, -0.2), (0.25, -0.02, -0.17), (0.24, -0.07, -0.16)], [(0.006, 0.0015)] * 4, 1)
badge = box('badge', (0.24, -0.1, -0.16), (0.055, 0.075, 0.004), RZ(0.15), 0.002, 1)
lb = join([lan, badge], 'lanyard'); shade(lb, 0.9)
paint(lb, lambda g, n: np.where((g[:, 1] < -0.06)[:, None], np.where((np.abs(g[:, 1] + 0.09) < 0.012)[:, None], C(0xd8c8a8, len(g)), C(0xf0f0ec, len(g))), C(0x2a4a8a, len(g))))
give(lb, M_PAPER)
shell_parts += [np_, hook, lb]
# the flesh: welts grown up over the inner trims along the spine and across the hips, sinews into the boards
F = []
for sx in (-1, 1):
    pts = [(sx * (0.07 + 0.02 * math.sin(t * 7)), 0.27 - t * 0.56, -0.11 - 0.02 * math.sin(t * 3)) for t in np.linspace(0, 1, 9)]
    F.append(skin_tube(f'welt{sx}', pts, [0.022, 0.03, 0.026, 0.034, 0.028, 0.03, 0.025, 0.03, 0.02], 1))
    for j in range(3):
        y = 0.18 - j * 0.18
        F.append(skin_tube(f'sinew{sx}{j}', [(sx * 0.08, y, -0.1), (sx * 0.14, y - 0.02, -0.13), (sx * 0.2, y - 0.03, -0.17)], [0.012, 0.007, 0.01], 1))
rt = np.random.RandomState(31)
for sx in (-1, 1):
    for j in range(4):
        y = 0.24 - j * 0.15 + rt.uniform(-0.03, 0.03)
        pts = [(sx * 0.07, y, -0.13), (sx * 0.1, y + 0.01, -0.2), (sx * 0.14, y + rt.uniform(-0.03, 0.03), -0.205)]
        for k in range(3):
            q = pts[-1]
            pts.append((q[0] + sx * rt.uniform(0.03, 0.05), q[1] + rt.uniform(-0.03, 0.03), -0.204))
        F.append(skin_tube(f'root{sx}{j}', pts, [0.014, 0.011, 0.008, 0.006, 0.004, 0.0025], 1))
        q = pts[3]
        F.append(skin_tube(f'branch{sx}{j}', [q, (q[0] + sx * 0.03, q[1] + 0.04, -0.204), (q[0] + sx * 0.05, q[1] + 0.06, -0.203)], [0.005, 0.0035, 0.002], 1))
F.append(skin_tube('hipwelt', [(-0.17, -0.24, -0.12), (0, -0.27, -0.13), (0.17, -0.24, -0.12)], [0.02, 0.03, 0.02], 1))
flesh = fuse(F, 'flesh', 0.004, 3500, 2)
def fdisp(g, n):
    f1, f2 = cells(g * [1, 3, 1], 120, 21)
    return smooth(0.0, 0.3, f1) * 0.002 - smooth(0.05, 0.0, f2 - f1) * 0.003 + nz(g, 200, 22) * 0.001
displace(flesh, fdisp)
shade(flesh)
def fcol(g, n):
    f1, f2 = cells(g * [1, 3, 1], 120, 21)
    c = hexmix(0xc05a64, 0xe89090, smooth(-0.5, 0.5, nz(g, 60, 23, 2)))
    c = c + (C(0xf4c4b8) - c) * (smooth(0.2, 0.0, f1) * 0.5)[:, None]                         # pale scar ridges
    c = c + (C(0x3a0a12) - c) * (smooth(0.05, 0.0, f2 - f1) * 0.85)[:, None]                  # wet dark cracks
    st = (np.abs(np.mod(g[:, 1] + 0.3, 0.06) - 0.03) < 0.003) & (np.abs(np.abs(g[:, 0]) - 0.075) < 0.012)
    return np.where(st[:, None], C(0xc8ccd4, len(g)), c)                                       # staples
paint(flesh, fcol)
give(flesh, M_FLESH)
shell_parts.append(flesh)
shell = join(shell_parts, 'shell'); shell.data.name = 'shell'
side = place(panel('side', 0.2, 0.36, 0.04, 14), M(T(0.24, 0.04, -0.1), RZ(-0.95), RY(math.pi)))
side.name = 'side'; side.data.name = 'side'
print('[hermit] tris', tris(shell), tris(side))
finish_pixel([shell, side], 'hermit', tpm=48, poly=3000, spikes=0.95)
