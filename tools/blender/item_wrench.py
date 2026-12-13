"""The wrench (item 'wrench'): a 250 mm adjustable wrench lying flat. A drop-forged chrome-vanadium body, satin
chrome dulled with grime: the fixed jaw, the sliding jaw on its rack, the knurled worm in its window; an I-beam
handle with a recessed channel each side and a hang hole at the end; the chrome worn through to grey steel on the
edges, rust freckles. Item frame: flat in the floor plane, the head at +x, the handle at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
TH = 0.0118
# the handle: a tapered bar with a round end
def hw(x):
    t = (x + 0.19) / 0.21
    return 0.0098 + 0.0026 * t
out = [(x, hw(x)) for x in np.linspace(-0.178, 0.02, 16)]
end = [(-0.178 - 0.0102 * math.sin(a), 0.0102 * math.cos(a)) for a in np.linspace(0.15, math.pi - 0.15, 9)]
outline = out[::-1] + end + [(x, -w) for (x, w) in out]
hd = extrude('handle', outline[::-1], TH * 0.86, bevel=0.0014, segs=2)
xform(hd, T(0, -TH * 0.43, 0))
dense(hd, 0.006)
for s_ in (1, -1):                                     # the channel recessed in each face
    inner = [(x, hw(x) - 0.0042) for x in np.linspace(-0.16, 0.0, 12)]
    ch = extrude('ch', [(x, w) for (x, w) in inner[::-1]] + [(x, -w) for (x, w) in inner], 0.004, bevel=0.0008, segs=1)
    xform(ch, T(0, s_ * TH * 0.43 - (0.004 if s_ > 0 else 0) + s_ * 0.0028, 0))
    boolean(hd, ch)
boolean(hd, cyl('hole', (-0.178, 0, 0), 0.0052, 0.05, 20))
# the head: a boss round the jaws, the jaw opening and the worm window cut out of it
head = cyl('head', (0.042, 0, 0.002), 0.0285, TH, 40, bevel=0.0014)
dense(head, 0.006)
boolean(head, box('open', (0.066, 0, 0.0035), (0.05, 0.05, 0.0175)))          # the jaw gap
boolean(head, box('gap', (0.05, 0, -0.0062), (0.06, 0.05, 0.0009)))           # the sliding jaw's parting line
boolean(head, box('win', (0.033, 0, -0.019), (0.016, 0.05, 0.0105)))          # the worm window
body = join([hd, head], 'body')
shade(body, sharp=math.radians(35))
def bcol(g, n):
    c = hexmix(0x5e666c, 0x7a8288, smooth(-0.6, 0.6, nz(g * [0.1, 1, 1], 900, 130)))
    grime = smooth(0.2, 0.8, nz(g, 120, 131, 2)) * 0.3 + smooth(0.6, 0.2, np.abs(n[:, 1])) * 0.3
    c = c + (C(0x3e3a34) - c) * grime[:, None]
    rust = smooth(0.72, 0.82, nz(g, 600, 132, 2)) * 0.6
    return c + (C(0x6a3a1e) - c) * rust[:, None]
paint(body, bcol, edge=0xc8d0d4)
give(body, M_CHROME)
# the worm: a knurled screw across the window, its axis along z
wprof = [(0.0, -0.005)]
for k in range(9):
    z = -0.0048 + k * 0.0011
    wprof += [(0.0042, z), (0.0054, z + 0.0004), (0.0054, z + 0.0006), (0.0042, z + 0.001)]
wprof += [(0.0, 0.0052)]
worm = lathe('worm', wprof, 20)
xform(worm, M(T(0.033, 0, -0.019), RX(math.pi / 2)))
shade(worm, sharp=math.radians(40))
paint(worm, lambda g, n: hexmix(0x4e555a, 0x7a8288, smooth(0.0, 0.8, np.abs(g[:, 1]) / 0.005)), edge=0xb8c0c4)
give(worm, M_STEEL)
m = join([body, worm], 'main')
budget(m)
ground([m])
finish([m], 384, 160, 'wrench', angle=70, spikes=0.7)
