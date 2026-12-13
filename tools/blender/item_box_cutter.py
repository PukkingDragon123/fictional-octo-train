"""The box cutter (item 'box_cutter'): an 18 mm snap-off utility knife lying on its side. A yellow ABS body with a
black rubber grip overmoulded along the back, its diamond texture worn smooth; a steel channel along the spine
with a ribbed black slider; a steel nose guide; the segmented blade run out a few segments, its snap lines etched
across at the slant of its point, the edge honed bright, a little rust; the end cap with the snapping slot.
Item frame: flat in the floor plane, blade edge toward +z, the cap end at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
B0, B1 = -0.082, 0.058
def hz(x):
    u = (x - B0) / (B1 - B0)
    return 0.0118 - 0.0006 * math.sin(u * math.pi) * smooth(0.0, 0.3, u) - 0.0040 * smooth(0.82, 1.0, u)
def hy(x):
    u = (x - B0) / (B1 - B0)
    return 0.0082 - 0.0024 * smooth(0.85, 1.0, u)
def zc(x):
    u = (x - B0) / (B1 - B0)
    return 0.0006 * math.sin(u * math.pi) - 0.0018 * smooth(0.82, 1.0, u)
body = handle_loft('body', B0, B1, hz, hy, zc, n=70, nsec=28, sq=3.4, round_end=0.004)
GR0, GR1 = -0.074, 0.03
zc0 = lambda x: np.array([zc(v) for v in x])
def gripd(g, n):
    x = g[:, 0]
    on = smooth(GR0, GR0 + 0.004, x) * smooth(GR1 - 0.03 * smooth(-0.01, 0.01, g[:, 2]), GR1 - 0.004 - 0.03 * smooth(-0.01, 0.01, g[:, 2]), x) * smooth(-0.009, -0.005, g[:, 2] - zc0(x))
    dia = np.abs(np.sin((x + g[:, 2]) * 1400)) * np.abs(np.sin((x - g[:, 2]) * 1400))
    return 0.0006 * on + 0.00025 * on * dia
displace(body, gripd)
shade(body)
def bcol(g, n):
    x = g[:, 0]
    yel = hexmix(0xc08c0e, 0xd8a41c, smooth(-0.5, 0.5, nz(g, 300, 70)))
    yel = yel + (C(0x6a5a2a) - yel) * (smooth(0.3, 0.8, nz(g, 120, 71, 2)) * 0.3)[:, None]        # grime
    rub = hexmix(0x1a1c1e, 0x2a2d30, smooth(-0.5, 0.5, nz(g, 500, 72)))
    on = smooth(GR0, GR0 + 0.004, x) * smooth(GR1 - 0.03 * smooth(-0.01, 0.01, g[:, 2]), GR1 - 0.004 - 0.03 * smooth(-0.01, 0.01, g[:, 2]), x) * smooth(-0.009, -0.005, g[:, 2] - zc0(x))
    c = yel + (rub - yel) * on[:, None]
    cap = x < B0 + 0.006
    c = np.where(cap[:, None], hexmix(0x1e2022, 0x303336, 0.5), c)
    return c
paint(body, bcol, edge=0xf4d050)
give(body, M_PLASTIC)
# the steel channel along the spine (-z) and the nose guide
ch = box('channel', (-0.004, 0, -0.0118), (0.11, 0.0128, 0.0016), bevel=0.0004, segs=1)
dense(ch, 0.003); shade(ch, sharp=math.radians(40))
paint(ch, lambda g, n: hexmix(0x4e5458, 0x5e6468, smooth(-0.6, 0.6, nz(g * [0.02, 1, 1], 2500, 76))), edge=0xa8b0b4)
give(ch, M_PAINT)
nose = box('nose', (0.052, 0, -0.0035), (0.014, 0.0098, 0.0088), bevel=0.0012, segs=2)
slotc = box('slotc', (0.06, 0, -0.0012), (0.03, 0.0012, 0.0118))
boolean(nose, slotc)
capslot = box('capslot', (B0 + 0.003, 0, 0.004), (0.003, 0.0014, 0.016))
stl = dense(nose, 0.0025)
shade(stl, sharp=math.radians(40))
paint(stl, lambda g, n: hexmix(0x7a8288, 0x949ca2, smooth(-0.6, 0.6, nz(g * [0.02, 1, 1], 2500, 73))), edge=0xd8dee2)
give(stl, M_CHROME)
boolean(body, capslot)
# the slider: a ribbed black button standing out of the channel
sl = box('slider', (-0.018, 0, -0.0138), (0.018, 0.0088, 0.0034), bevel=0.0012, segs=2)
def sribs(g, n):
    on = smooth(0.4, 0.8, -n[:, 2])
    return 0.0004 * on * smooth(0.3, 0.7, np.sin((g[:, 0] + 0.018) * 2 * math.pi / 0.0022) ** 2)
dense(sl, 0.0012); displace(sl, sribs)
shade(sl, sharp=math.radians(50))
paint(sl, lambda g, n: hexmix(0x161819, 0x2a2c2e, smooth(-0.6, 0.6, nz(g, 900, 74))), edge=0x606468)
give(sl, M_RUBBER)
# the blade: 18 mm segmented, run out past the nose, its point slanted toward the edge
X0, X1 = 0.03, 0.094
SL = 0.0105
def spine(x): return -0.0078 + 0.0156 * np.clip((x - (X1 - SL)) / SL, 0, 1)
def edge(x): return 0.0078
def thick(u, x): return 0.0005 * (1 - smooth(0.88, 1.0, u) * 0.7) + 0.00006
blade = blade_mesh('blade', X0, X1 - 0.0002, spine, edge, thick, nx=56, us=np.r_[np.linspace(0, 0.88, 7), np.linspace(0.92, 1, 3)], sharp=30)
xform(blade, T(0, 0, -0.0035))
def blcol(g, n):
    u = np.clip((g[:, 2] + 0.0035 + 0.0078) / 0.0156, 0, 1)
    c = steel_col(g, u, bev=0.88, flats=(0x8a9298, 0xa2aab0), bright=(0xd4dce0, 0xeef2f4), rust=0.6, seed=75)
    d = g[:, 0] - (X1 - SL) - u * SL                                             # distance along x from the point's slant line
    snap = np.abs(((d) / 0.009) % 1.0 - 0.5) > 0.47
    c = c * (1 - 0.35 * snap * (g[:, 0] < X1 - 0.002))[:, None]
    return c
paint(blade, blcol, edge=0xffffff)
give(blade, M_STEEL)
m = join([body, ch, stl, sl, blade], 'main')
xform(m, RX(math.pi))                     # the slider's edge toward the viewer (+z), the blade's edge away
budget(m)
ground([m])
finish([m], 512, 192, 'box_cutter', angle=70, spikes=0.7)
