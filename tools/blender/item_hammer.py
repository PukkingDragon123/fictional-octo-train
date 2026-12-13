"""The hammer (item 'hammer'): a 16 oz claw hammer lying on its cheek. A drop-forged head: a round domed face,
chamfered and polished, on an octagonal neck; a cheeked body round the eye; a curved claw split by a V nail slot,
its tines ground bright inside. Black enamel worn off the edges and chipped; a few rust freckles; old blood dried in
the face's chamfer and the slot. A varnished hickory handle: oval, slim at the throat, swelling to the grip, a flared
butt; its end grain and a steel wedge show through the top of the eye. Grime worn into the grip, dents.
Item frame: handle along x (grip at -x), the head at +x with the face toward +z and the claw curling toward -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ikit import *

reset(24)
imats(globals())
HX = 0.147                                   # the head's centreline (x)
# ---- the head: swept along its axis from the claw tip to the face (path in game space)
path = []
for k in np.linspace(0, 1, 16):              # the claw: curling toward -x as it runs out to -z
    a = k * math.radians(48)
    rr = 0.07
    path.append((HX - rr * (1 - math.cos(a)), 0, -0.022 - rr * math.sin(a)))
path = path[::-1]
for z in np.linspace(-0.020, 0.052, 30):
    path.append((HX, 0, z))
for z in [0.0535, 0.0548, 0.0558, 0.0563]:
    path.append((HX, 0, z))
path = [np.array(p) for p in path]
L = np.r_[0, np.cumsum([np.linalg.norm(path[i + 1] - path[i]) for i in range(len(path) - 1)])]
Lt = L[-1]
NSEC = 32
def sec_at(i):
    z = path[i][2]
    if i < 15:                               # the claw: thinning toward the tip, narrowing in x
        k = 1 - i / 15
        return ellipse(0.0155 * (1 - 0.72 * k), 0.0122 * (1 - 0.18 * k), NSEC, sq=3.2 - 1.0 * k)
    if z < 0.022:                            # the body round the eye: a cheeked block
        sw = 1 + 0.06 * math.cos(z / 0.022 * math.pi / 2)
        return ellipse(0.0178, 0.0128 * sw, NSEC, sq=3.6)
    if z < 0.03:                             # the shoulder into the neck
        k = smooth(0.022, 0.03, z)
        return ellipse(0.0178 - 0.0062 * k, 0.0128 - 0.0012 * k, NSEC, sq=3.6 - 1.4 * k)
    if z < 0.046:                            # the octagonal-ish neck, flaring to the face
        k = smooth(0.036, 0.046, z)
        return ellipse(0.0116 + 0.003 * k, 0.0116 + 0.003 * k, NSEC, sq=2.6 - 0.6 * k)
    if z < 0.0535:
        return ellipse(0.0146, 0.0146, NSEC)
    r = {0.0535: 0.0146, 0.0548: 0.0136, 0.0558: 0.0118, 0.0563: 0.0085}[round(z, 4)]
    return ellipse(r, r, NSEC)
head = sweep('head', None, lambda t: [(p[0], p[1]) for p in sec_at(int(round(t * (len(path) - 1))))], path=path, up=(0, 1, 0))
# the nail slot: a V wedge down the claw
cl = [path[i] for i in range(0, 16)]
def slot_prof(t):
    w = 0.0003 + 0.0042 * (1 - t) ** 1.2
    return [(-0.03, -w), (0.03, -w), (0.03, w), (-0.03, w)]
ext = [cl[0] + (cl[0] - cl[1]) * 3] + cl
slot = sweep('slot', None, lambda t: [(a, b) for a, b in slot_prof(t)], path=ext, up=(0, 1, 0))
boolean(head, slot)
# a ring groove where the neck meets the face: a forging line
bevel_mod(head, 0.0005, 1, angle=0.9)
shade(head, sharp=math.radians(40))
pA = np.array(path)
def head_col(g, n):
    t = nearest_param(g, pA); s = t * Lt
    zf = g[:, 2]
    enamel = hexmix(0x181b1e, 0x23272b, smooth(-0.5, 0.5, nz(g, 160, 3)))
    steel = hexmix(0x8c949c, 0xc4ccd2, smooth(-0.5, 0.5, nz(g * [1, 1, 0.3], 300, 4)))
    polish = smooth(0.0505, 0.0525, zf)                                  # the face and its chamfer: ground bright
    tip = smooth(0.012, 0.0, s)                                          # the claw tips: ground
    inner = smooth(0.0018, 0.0006, np.abs(g[:, 1])) * (zf < -0.02)       # the slot's flanks
    c = enamel + (steel - enamel) * np.clip(polish + tip + inner, 0, 1)[:, None]
    chips = smooth(0.74, 0.8, nz(g, 380, 9, 2)) * (1 - polish)
    c = c + (C(0x5a6066) - c) * chips[:, None]
    rust = smooth(0.7, 0.82, nz(g, 500, 12, 2)) * 0.6
    c = c + (C(0x6e3a1e) - c) * rust[:, None]
    face_r = np.hypot(g[:, 0] - HX, g[:, 1])
    bl = smooth(0.0135, 0.0146, face_r) * smooth(0.049, 0.0535, zf) * 0.9 + inner * 0.7
    c = blood(c, g, bl, seed=41, scale=700)
    return c
paint(head, head_col, edge=0xb4bcc4)
give(head, M_BLACKOX)

# ---- the handle: hickory, oval, swept along x from the butt to just through the top of the eye
X0, X1 = -0.168, HX + 0.0182
def hsec(t):
    x = X0 + t * (X1 - X0)
    u = (x - X0) / (HX - X0)                                             # 0 butt, 1 head centre
    wz = 0.0145 + 0.0015 * smooth(0.1, 0.0, u) - 0.0040 * smooth(0.45, 0.8, u) + 0.0032 * smooth(0.82, 0.93, u)
    wy = 0.0105 + 0.0010 * smooth(0.1, 0.0, u) - 0.0026 * smooth(0.45, 0.8, u) + 0.0004 * smooth(0.82, 0.93, u)
    wz = min(wz, 0.0136 if x > HX - 0.017 else 1); wy = min(wy, 0.0068 if x > HX - 0.017 else 1)
    return [(p[0], p[1]) for p in ellipse(wz, wy, 20, sq=2.2)]
hp = [np.array((x, 0.0, 0.0)) for x in np.r_[np.linspace(X0, X0 + 0.004, 4), np.linspace(X0 + 0.008, X1, 46)]]
def hsec2(t):
    i = int(round(t * (len(hp) - 1)))
    x = hp[i][0]
    if x < X0 + 0.0045:                                                  # the butt: rounded off
        k = (x - X0) / 0.0045
        return [(a * (0.82 + 0.18 * math.sqrt(k)), b * (0.82 + 0.18 * math.sqrt(k))) for a, b in hsec((X0 + 0.0045 - X0) / (X1 - X0))]
    return hsec((x - X0) / (X1 - X0))
handle = sweep('handle', None, hsec2, path=hp, up=(0, 1, 0))
# the sweep's side axis for a path along +x with up y is -z or +z: fine either way, the section is symmetric
def dents(g, n):
    d = smooth(0.72, 0.9, nz(g, 260, 21)) * 0.0004
    return -d
displace(handle, dents)
shade(handle)
def wood(g, n):
    x = g[:, 0]
    grain = nz(g * [0.03, 1.0, 1.0], 1500, 5) + 0.25 * nz(g * [0.05, 1, 1], 500, 6)
    c = hexmix(0x8a6644, 0xab8862, smooth(-0.7, 0.7, grain))
    rings = smooth(0.7, 0.95, np.abs(np.sin((g[:, 1] * 1.6 + g[:, 2] * 0.4 + 0.12 * nz(g, 60, 7)) * 900)))
    c = c * (1 - 0.13 * rings)[:, None]
    grime = np.exp(-((x + 0.09) / 0.055) ** 2)
    c = c + (C(0x5a3a22) - c) * (grime * (0.35 + 0.25 * smooth(-0.3, 0.5, nz(g, 200, 8))))[:, None]
    endg = x > HX + 0.0176                                               # the end grain in the eye
    rr = np.hypot(g[:, 1] * 1.6, g[:, 2])
    eg = hexmix(0x8a5a2c, 0xb88850, 0.5 + 0.5 * np.sin(rr * 2200))
    c = np.where(endg[:, None], eg, c)
    c = blood(c, g, smooth(HX - 0.07, HX - 0.03, x) * 0.6 * (x < HX - 0.02), seed=44, scale=500)
    return c
paint(handle, wood, edge=0xd8b07a)
give(handle, M_HWOOD)

# ---- the wedge driven across the top of the eye, and two little round pins
wedge = box('wedge', (X1 + 0.0002, 0, 0), (0.0012, 0.0016, 0.024), bevel=0.0003, segs=1)
pins = []
for zz in (-0.0075, 0.0075):
    pins.append(cyl('pin', (X1 + 0.0002, 0, zz), 0.0018, 0.0012, 10, axis='x'))
wedge = dense(join([wedge] + pins, 'wedge'), 0.002)
shade(wedge, sharp=math.radians(50))
paint(wedge, lambda g, n: hexmix(0x50565c, 0x8a9096, smooth(-0.5, 0.5, nz(g, 600, 30))), edge=0xc0c8ce)
give(wedge, M_STEEL)

m = join([head, handle, wedge], 'main')
# lay it on its cheek: tip about z so the butt and the head's cheek both touch
g = get_co(m)
lo_b = g[g[:, 0] < X0 + 0.03][:, 1].min(); lo_h = g[g[:, 0] > HX - 0.02][:, 1].min()
xb = X0 + 0.015
ang = math.atan2(lo_h - lo_b, HX - xb)
xform(m, RZ(-ang))
ground([m])
finish([m], 512, 256, 'hammer', angle=70)
