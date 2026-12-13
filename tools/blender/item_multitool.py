"""The multitool (item 'multitool'): a folding pliers multitool lying closed. Two stainless channel handles with
rounded edges and a bead-blasted face, the folded blades and drivers showing as a layered stack of tangs between
them, a lanyard ring at the end; the needle-nose pliers head folded out of the far end, its jaws and the wire
cutter, the pivot screws. Item frame: flat in the floor plane, the pliers at +x, the ring at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
L0, L1 = -0.052, 0.046
def hw(x): return 0.0102 - 0.0012 * smooth(0.02, 0.046, x)
parts = []
for s_ in (1, -1):                                  # the two channel handles (each a U open toward the middle)
    out = [(x, hw(x)) for x in np.linspace(L0 + 0.006, L1, 10)]
    endc = [(L0 + 0.006 - 0.006 * math.sin(a), 0.0102 * math.cos(a)) for a in np.linspace(0.3, math.pi - 0.3, 7)]
    o = out[::-1] + endc + [(x, -w) for (x, w) in out]
    h = extrude('handle', o[::-1], 0.0034, bevel=0.0011, segs=2)
    xform(h, T(0, s_ * 0.0058 - 0.0017, 0))
    dense(h, 0.006)
    parts.append(h)
hds = join(parts, 'handles')
shade(hds, sharp=math.radians(35))
def hcol(g, n):
    c = hexmix(0x7a8288, 0x8e969c, smooth(-0.6, 0.6, nz(g, 1600, 160)))
    face = smooth(0.7, 0.95, np.abs(n[:, 1]))
    c = c * (1 - 0.08 * face)[:, None]
    scuff = smooth(0.7, 0.85, nz(g * [1, 1, 0.2], 700, 161)) * 0.25
    return c + (C(0xb0b8bc) - c) * scuff[:, None]
paint(hds, hcol, edge=0xc8d0d4)
give(hds, M_STEEL)
# the tool stack between the handles: thin layers, each its own tone
stack = []
tones = [0x6e767c, 0x8a9298, 0x5e666c, 0x9aa2a8, 0x6a7278]
for k, tone in enumerate(tones):
    y = -0.0036 + k * 0.0018
    b = box('tang', (-0.004 + 0.002 * (k % 2), y, 0.0), (0.084 - 0.004 * (k % 3), 0.0014, 0.0168 - 0.001 * (k % 2)), bevel=0.0005, segs=1)
    dense(b, 0.006)
    paint(b, lambda g, n, tone=tone: hexmix(tone, tone + 0x101010, 0.5 + 0.4 * nz(g, 800, 162 + k)), edge=0xc0c8cc)
    stack.append(b)
st = join(stack, 'stack')
give(st, M_STEEL)
# the pliers head: needle-nose jaws out of the +x end
o = [(0.044, 0.0072), (0.06, 0.0062), (0.084, 0.0024), (0.088, 0.0), (0.084, -0.0024), (0.06, -0.0062), (0.044, -0.0072)]
jaw = extrude('jaw', o[::-1], 0.0064, bevel=0.0007, segs=1)
xform(jaw, T(0, -0.0032, 0))
dense(jaw, 0.004)
boolean(jaw, box('split', (0.075, 0, 0), (0.03, 0.02, 0.0005)))
shade(jaw, sharp=math.radians(35))
def jcol(g, n):
    c = hexmix(0x7e868c, 0x969ea4, smooth(-0.5, 0.5, nz(g, 900, 168)))
    teeth = smooth(0.066, 0.07, g[:, 0]) * (0.5 + 0.5 * np.sign(np.sin(g[:, 0] * 3000)))
    return c * (1 - 0.3 * teeth * smooth(0.6, 0.9, np.abs(n[:, 1])))[:, None]
paint(jaw, jcol, edge=0xd0d6da)
give(jaw, M_STEEL)
pins = []
for x in (0.04, -0.044):
    for s_ in (1, -1):
        pins.append(rivet('pin', x, s_ * 0.0075, 0.0, 0.0034, up=s_, h=0.0006, ring=True))
ring = loop_ring('ring', 0, 0, 0.0055, 0.0055, 0.0008, 0.0008, n=20, m=8)
xform(ring, M(T(L0 - 0.002, 0, 0), RX(math.pi / 2)))
pr = join(pins + [ring], 'pins')
shade(pr, sharp=math.radians(45))
paint(pr, lambda g, n: hexmix(0x5a6268, 0x8a9298, smooth(0.2, 0.95, np.abs(n[:, 1]))), edge=0xd0d6da)
give(pr, M_CHROME)
m = join([hds, st, jaw, pr], 'main')
budget(m)
ground([m])
finish([m], 384, 160, 'multitool', angle=70)
