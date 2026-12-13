"""The crowbar (item 'crowbar'): a forged gooseneck wrecking bar lying on its side. 22 mm hexagonal bar stock with
crisp rounded corners; at one end a flat chisel, forged out wide and thin, bent a little and ground square; at the
other a tight gooseneck turning back on itself into a flattened claw split by a V nail notch. Old dark red enamel,
worn through on every hex corner and in patches where hands hold it, grimy; both ends bare forged steel, polished
where they bite, rust in the pits, the paint stopping in a ragged line. Item frame: chisel (grip) at -x, the hook
at +x curling round toward -z, lying in the floor plane (the flats of the chisel and claw stand vertical)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(24)
R = 0.0112                      # to the flats: a 22 mm hex bar
HEX = rounded_poly(6, 1.0, corner=0.14, per=3)

# the centreline: the chisel (bent ~11 degrees toward -z), the straight shaft, the gooseneck, the claw
path = []
for x in np.linspace(-0.318, -0.262, 12):
    path.append((x, 0, (x + 0.262) * 0.2))
for x in np.linspace(-0.256, 0.2, 34):
    path.append((x, 0, 0.0))
cx, rr = 0.2, 0.029
cz = -rr
PH = math.radians(192)
for ph in np.linspace(0.0, PH, 40)[1:]:
    path.append((cx + rr * math.sin(ph), 0, cz + rr * math.cos(ph)))
dx, dz = math.cos(PH), -math.sin(PH)
ex, ez = path[-1][0], path[-1][2]
for k in np.linspace(0, 0.05, 14)[1:]:
    path.append((ex + dx * k, 0, ez + dz * k))
path = [np.array(p) for p in path]
seglen = np.r_[0, np.cumsum([np.linalg.norm(path[i + 1] - path[i]) for i in range(len(path) - 1)])]
Ltot = seglen[-1]
CH, CL = 0.06, 0.058             # how far the chisel and the claw are forged out

def prof(t):
    s = t * Ltot; e = Ltot - s
    a_k, b_k = 1.0, 1.0
    if s < CH:                                   # the chisel: thin across the bend plane, spread wide the other way
        u = smooth(0, 1, 1 - s / CH)
        a_k = 1 - 0.8 * u; b_k = 1 + 0.32 * u
    if e < CL:                                   # the claw: the same, spread wider still
        u = smooth(0, 1, 1 - e / CL)
        a_k = 1 - 0.74 * u; b_k = 1 + 0.5 * u
    return [(p[0] * R * a_k, p[1] * R * b_k) for p in HEX]

bar = sweep('bar', None, prof, path=path, up=(0, 1, 0))
# the chisel's tip: ground square across, with a short bevel on each face
cut(bar, [((-0.3165, 0, 0), (1, 0, 0))])
bm = bmesh.new(); bm.from_mesh(bar.data)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=V(-0.3165, 0, 0), plane_no=V(-1, 0, 0), clear_outer=True)
edges = [e for e in bm.edges if e.is_boundary]
bmesh.ops.holes_fill(bm, edges=edges, sides=0)
bm.to_mesh(bar.data); bm.free(); bar.data.update(); recalc(bar)
bevel_mod(bar, 0.0007, 1, angle=1.0)

# the nail notch: a V split down the middle of the claw's width, from the tip back
tip = path[-1]; dirc = (path[-1] - path[-5]); dirc /= np.linalg.norm(dirc)
side = np.cross(dirc, [0, 1, 0]); side /= np.linalg.norm(side)
base = tip + dirc * 0.006
pts = [base + side * 0.02 + [0, 0.0062, 0], base + side * 0.02 + [0, -0.0062, 0], base + side * 0.02 - dirc * 0.036,
       base - side * 0.02 + [0, 0.0062, 0], base - side * 0.02 + [0, -0.0062, 0], base - side * 0.02 - dirc * 0.036]
notch = obj('notch', [tuple(p) for p in pts], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)])
recalc(notch)
boolean(bar, notch)
shade(bar, sharp=math.radians(38))

pathA = np.array(path)
def bare_of(g, s, e):
    r = nz(g, 60, 17) * 0.012                    # where the paint stops: a ragged line, not a ring
    return np.maximum(smooth(0.082 + r, 0.07 + r, s), smooth(0.088 + r, 0.074 + r, e))
def colours(g, n):
    t = nearest_param(g, pathA)
    s = t * Ltot; e = Ltot - s
    paint_c = hexmix(0x561410, 0x7e2216, smooth(-0.6, 0.6, nz(g, 70, 3)))
    paint_c = paint_c + (C(0x3a1a12) - paint_c) * (smooth(0.1, 0.6, nz(g, 30, 4, 2)) * 0.45)[:, None]     # old grime
    steel = hexmix(0x3e4248, 0x5c626a, smooth(-0.5, 0.5, nz(g, 140, 7)))
    # worn through in patches where hands hold it, and scraped along its length
    hands = np.maximum(np.exp(-((s - 0.16) / 0.04) ** 2), np.exp(-((s - 0.3) / 0.03) ** 2))
    worn = smooth(0.42, 0.6, nz(g, 180, 5, 2) + hands * 0.55) + smooth(0.7, 0.82, nz(g * [0.3, 3, 3], 200, 6)) * 0.5
    paint_c = paint_c + (steel - paint_c) * np.clip(worn, 0, 1)[:, None]
    rust = smooth(0.2, 0.5, nz(g, 180, 11, 2)) * 0.75
    bare_c = steel + (C(0x5a2c14) - steel) * rust[:, None]
    forge = smooth(0.0, 0.5, nz(g, 40, 12)) * 0.35                      # forge scale, blue-black
    bare_c = bare_c + (C(0x24282e) - bare_c) * forge[:, None]
    polish = np.maximum(smooth(0.03, 0.0, s), smooth(0.03, 0.0, e))
    bare_c = bare_c + (C(0xc4ccd4) - bare_c) * polish[:, None]
    return paint_c + (bare_c - paint_c) * bare_of(g, s, e)[:, None]

paint(bar, colours, edge=lambda g, n: hexmix(0x5a6068, 0x7a8188, smooth(-0.5, 0.5, nz(g, 200, 13))))
m_paint = material('cb_paint', grain=(220, 0.12), ao=(0.012, 0.6), wear=(0.52, 0.58, 0.45), surf='paint')
m_steel = material('cb_steel', grain=(300, 0.14), ao=(0.01, 0.45), wear=(0.52, 0.58, 0.4), surf='steel')
def is_bare(c, n):
    t = nearest_param(c, pathA); s = t * Ltot
    return (bare_of(c, s, Ltot - s) > 0.5).astype(int)
assign(bar, [m_paint, m_steel], is_bare)
bar.name = 'main'; bar.data.name = 'main'
ground([bar])
finish([bar], 512, 256, 'crowbar')
