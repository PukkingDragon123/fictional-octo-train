"""The bolt cutters (item 'bolt_cutters'): 18-inch bolt cutters lying flat, closed. Short forged jaws ground to
chisel edges meeting in the middle, bolted between two pairs of link plates with hex bolts and the adjuster;
long tubular steel arms in chipped red enamel, black ribbed rubber grips flared at the ends. Item frame: flat in the
floor plane, the jaws at +x, the grips at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
parts = []
# the jaws: two thick wedges, their cutting edges meeting on z = 0
for s_ in (1, -1):
    o = [(0.15, s_ * 0.0005), (0.162, s_ * 0.006), (0.155, s_ * 0.016), (0.128, s_ * 0.022), (0.105, s_ * 0.02), (0.1, s_ * 0.004), (0.13, s_ * 0.0005)]
    if s_ < 0: o = o[::-1]
    j = extrude('jaw', o[::-1] if s_ > 0 else o, 0.016, bevel=0.0012, segs=2)
    xform(j, T(0, -0.008, 0))
    dense(j, 0.005)
    parts.append(j)
jaws = join(parts, 'jaws')
shade(jaws, sharp=math.radians(35))
def jcol(g, n):
    c = hexmix(0x262a2e, 0x34383c, smooth(-0.5, 0.5, nz(g, 400, 150)))
    edge = smooth(0.006, 0.001, np.abs(g[:, 2])) * smooth(0.11, 0.13, g[:, 0])
    return c + (hexmix(0x8a9298, 0xb0b8bc, 0.5) - c) * edge[:, None]
paint(jaws, jcol, edge=0x9aa2a8)
give(jaws, M_BLACKOX)
# the link plates either side and their bolts
plates = []
for s_ in (1, -1):
    o = [(0.06, -0.022), (0.118, -0.026), (0.124, 0.0), (0.118, 0.026), (0.06, 0.022), (0.052, 0.0)]
    p = extrude('plate', o, 0.003, bevel=0.0008, segs=1)
    xform(p, T(0, s_ * 0.0095 - 0.0015, 0))
    dense(p, 0.006)
    plates.append(p)
bolts = []
for (x, z) in ((0.112, 0.012), (0.112, -0.012), (0.066, 0.012), (0.066, -0.012), (0.09, 0.0)):
    for s_ in (1, -1):
        b = loft('bolt', [s_ * 0.0108, s_ * 0.0138][::s_], lambda yy: [(p[0] * 0.0048, p[1] * 0.0048) for p in rounded_poly(6, 1.0, 0.1, 2)])
        g = get_co(b); g = g[:, [1, 0, 2]]; g[:, 0] += x; g[:, 2] += z; set_co(b, g); recalc(b)
        bolts.append(b)
link = join(plates + bolts, 'links')
shade(link, sharp=math.radians(40))
paint(link, lambda g, n: hexmix(0x2a2e32, 0x3a3e42, 0.5 + 0.4 * nz(g, 500, 151)), edge=0x9aa2a8)
give(link, M_BLACKOX)
# the arms: steel tubes in red enamel, the grips over their ends
arms = []
for s_ in (1, -1):
    path = [(0.07, 0, s_ * 0.008), (0.0, 0, s_ * 0.011), (-0.15, 0, s_ * 0.016), (-0.3, 0, s_ * 0.021)]
    a = sweep('arm', path, lambda t: ellipse(0.0092, 0.0092, 16), n=24)
    arms.append(a)
arm = join(arms, 'arms')
shade(arm)
def acol(g, n):
    c = hexmix(0x6a1410, 0x82201a, smooth(-0.5, 0.5, nz(g, 200, 152)))
    chip = smooth(0.62, 0.72, nz(g, 500, 153, 2))
    return c + (C(0x4a5056) - c) * chip[:, None]
paint(arm, acol, edge=0x8a9298)
give(arm, M_PAINT)
grips = []
for s_ in (1, -1):
    path = [(-0.13, 0, s_ * 0.0154), (-0.22, 0, s_ * 0.0184), (-0.312, 0, s_ * 0.0216)]
    def gs(t):
        r = 0.0118 + 0.0022 * smooth(0.88, 1.0, t) + 0.0008 * smooth(0.06, 0.0, t)
        return ellipse(r, r, 20)
    gr = sweep('grip', path, gs, n=60)
    displace(gr, lambda g, n: -0.0008 * smooth(0.4, 0.8, np.sin(g[:, 0] * 2 * math.pi / 0.006) ** 2) * smooth(-0.135, -0.14, g[:, 0]) * smooth(-0.3, -0.29, g[:, 0]))
    grips.append(gr)
grip = join(grips, 'grips')
shade(grip)
paint(grip, lambda g, n: hexmix(0x141516, 0x222426, 0.5 + 0.4 * nz(g, 500, 154)), edge=0x4a4e52)
give(grip, M_RUBBER)
m = join([jaws, link, arm, grip], 'main')
budget(m)
ground([m])
finish([m], 512, 192, 'bolt_cutters', angle=70, spikes=0.7)
