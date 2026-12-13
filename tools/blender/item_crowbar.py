"""The crowbar (item 'crowbar'): a forged gooseneck wrecking bar lying on its side. Thick hexagonal bar stock with
rounded corners, red enamel worn through at the hex corners and in rings where hands hold it, the chisel end bent a
little and ground thin, the gooseneck curling round to a flattened claw split by a nail notch, both ends bare forged
steel, polished where they bite, rust in the pits. Item frame: chisel (grip) at -x, the hook at +x curling to -z."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(24)
R = 0.0132                      # to the flats: a 26 mm hex bar
HEX = rounded_poly(6, 1.0, corner=0.22, per=3)

# the centreline, in the floor plane at the bar's height: chisel tip, a slight bend, the shaft, the gooseneck arc
path = []
for x in np.linspace(-0.312, -0.25, 14):            # the chisel end, bent ~14 degrees toward -z
    path.append((x, 0, (x + 0.25) * 0.25))
for x in np.linspace(-0.245, 0.15, 30)[0:]:
    path.append((x, 0, 0.0))
cx, cz, rr = 0.15, -0.05, 0.05
for ph in np.linspace(0.0, math.radians(205), 44)[1:]:
    path.append((cx + rr * math.sin(ph), 0, cz + rr * math.cos(ph)))
ph = math.radians(205); dx, dz = math.cos(ph), -math.sin(ph)
ex, ez = path[-1][0], path[-1][2]
for k in np.linspace(0, 0.04, 10)[1:]:
    path.append((ex + dx * k, 0, ez + dz * k))
path = [np.array(p) for p in path]
seglen = np.r_[0, np.cumsum([np.linalg.norm(path[i + 1] - path[i]) for i in range(len(path) - 1)])]
Ltot = seglen[-1]

def prof(t):
    s = t * Ltot
    a_k, b_k = 1.0, 1.0
    if s < 0.055:                                   # the chisel: ground thin in the bend plane toward the tip
        u = 1 - s / 0.055
        a_k = 1 - 0.86 * smooth(0, 1, u); b_k = 1 + 0.08 * u
    e = Ltot - s
    if e < 0.06:                                    # the claw: flattened, a touch wider
        u = 1 - e / 0.06
        a_k = 1 - 0.84 * smooth(0, 1, u); b_k = 1 + 0.12 * u
    return [(p[0] * R * a_k, p[1] * R * b_k) for p in HEX]

# sweep by exact path points, re-sampled where it bends so the shaft stays light
bar = sweep('bar', None, lambda t: prof(t), path=path)
bevel_mod(bar, 0.0008, 1, angle=1.2)

# the nail notch: a V cut into the claw's tip, along its length
tip = path[-1]; dirc = (path[-1] - path[-6]); dirc /= np.linalg.norm(dirc)
side = np.cross(dirc, [0, 1, 0])
wedge_pts = []
for sgn in (-1, 1):
    base = tip + dirc * 0.004 + side * sgn * 0.02
    wedge_pts.append([base + [0, 0.0045, 0], base + [0, -0.0045, 0], base - dirc * 0.034])
verts = [tuple(p) for tri in wedge_pts for p in tri]
cut = obj('notch', verts, [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)])
recalc(cut)
boolean(bar, cut)
shade(bar, sharp=math.radians(40))

pathA = np.array(path)
def colours(g, n):
    t = nearest_param(g, pathA)
    s = t * Ltot; e = Ltot - s
    N = len(g)
    paint_c = hexmix(0x9e2219, 0xc23a26, smooth(-0.6, 0.6, nz(g, 90, 3)))
    # thin, chipped paint in rings where the hands go
    hands = np.maximum(np.exp(-((s - 0.2) / 0.03) ** 2), np.exp(-((s - 0.33) / 0.025) ** 2))
    chip = smooth(0.05, 0.25, nz(g, 260, 5, 2) + hands * 0.5)
    steel = hexmix(0x5c6168, 0x7c838b, smooth(-0.5, 0.5, nz(g, 140, 7)))
    paint_c = paint_c + (steel - paint_c) * (chip * hands)[:, None]
    bare = np.maximum(smooth(0.075, 0.055, s), smooth(0.075, 0.06, e))
    rust = smooth(0.25, 0.5, nz(g, 180, 11, 2)) * 0.7
    bare_c = steel + (C(0x6a3418) - steel) * rust[:, None]
    polish = np.maximum(smooth(0.02, 0.0, s), smooth(0.022, 0.0, e))
    bare_c = bare_c + (C(0xc4ccd4) - bare_c) * polish[:, None]
    # the painted edge where the bare end starts: a ragged line, a dark rim of old paint
    return paint_c + (bare_c - paint_c) * bare[:, None]

paint(bar, colours, edge=lambda g, n: hexmix(0x80878f, 0x9aa1a8, smooth(-0.5, 0.5, nz(g, 200, 13))))
m_paint = material('cb_paint', grain=(220, 0.1), ao=(0.01, 0.5), wear=(0.52, 0.58, 0.9), surf='paint')
m_steel = material('cb_steel', grain=(300, 0.14), ao=(0.01, 0.4), wear=(0.52, 0.58, 0.4), surf='steel')
assign(bar, [m_paint, m_steel], lambda c, n: (np.maximum(smooth(0.075, 0.055, nearest_param(c, pathA) * Ltot), smooth(0.075, 0.06, Ltot - nearest_param(c, pathA) * Ltot)) > 0.5).astype(int))
bar.name = 'main'; bar.data.name = 'main'
ground([bar])
finish([bar], 512, 256, 'crowbar')
