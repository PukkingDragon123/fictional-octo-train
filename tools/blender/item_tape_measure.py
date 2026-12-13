"""The tape measure (item 'tape_measure'): a yellow ABS case wrapped in black rubber at the rim, a steel hub boss
and screw on one side and a sprung steel belt clip on the other, a lock slider on top, a chrome mouth at the front;
the blade run out 16 cm along the floor, curved across like the real thing, printed with millimetre ticks and
centimetre numbers (every tenth in red), ending in a riveted hook folded down. Item frame: standing on its base,
the blade out along +x, the case (what a hand holds) at -x."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(24)
YEL, BLK = 0xf0be14, 0x1c1c1e
CW, CH, CT = 0.072, 0.068, 0.036            # case length (x), height, thickness (z)

def rrect(x0, y0, x1, y1, r_bl, r_br, r_tr, r_tl, per=8):
    pts = []
    for (cx, cy, r, a0) in ((x1 - r_br, y0 + r_br, r_br, -90), (x1 - r_tr, y1 - r_tr, r_tr, 0), (x0 + r_tl, y1 - r_tl, r_tl, 90), (x0 + r_bl, y0 + r_bl, r_bl, 180)):
        for k in range(per + 1):
            a = math.radians(a0 + 90 * k / per)
            pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return pts
# the case: the side outline (x, y) stood up through its thickness
# every corner radius stays above bevel + border inset + panel inset, so the offsets never fold over themselves
side = rrect(-CW, 0.0, 0.0, CH, 0.012, 0.012, 0.012, 0.024)
bm = bmesh.new()
vs = [bm.verts.new(V(x, y, -CT / 2)) for (x, y) in side]
f = bm.faces.new(vs); bmesh.ops.recalc_face_normals(bm, faces=[f])
r = bmesh.ops.extrude_face_region(bm, geom=[f])
for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co.y -= CT     # blender -y is game +z
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('case'); bm.to_mesh(me); bm.free()
case = link(bpy.data.objects.new('case', me))
bevel_mod(case, 0.0045, 4, angle=0.9)
# the side panels: a black rubber border inset round each, the yellow panel inside it standing a little proud
inset_faces(case, lambda c, n: abs(n[2]) > 0.99, 0.0045, 0.0)
inset_faces(case, lambda c, n: abs(n[2]) > 0.99 and abs(c[0] + CW / 2) < CW / 2 - 0.006 and abs(c[1] - CH / 2) < CH / 2 - 0.006, 0.0006, 0.0007)
# a rubber bumper band round the middle of the rim
cut(case, [((0, 0, CT * 0.22), (0, 0, 1)), ((0, 0, -CT * 0.22), (0, 0, 1))])
# the mouth: a slot in the front where the blade runs in
boolean(case, box('slot', (-0.004, 0.0062, 0), (0.016, 0.0045, 0.0275)))
def case_col(g, n):
    side = np.abs(n[:, 2]) > 0.95
    panel = side & (np.abs(g[:, 2]) > CT / 2 + 0.0003)
    band = (~side) & (np.abs(g[:, 2]) < CT * 0.22)
    border = side & ~panel
    yel = hexmix(YEL, 0xf6d040, smooth(-0.5, 0.5, nz(g, 120, 2)))
    blk = hexmix(BLK, 0x2e2e30, smooth(-0.5, 0.5, nz(g, 240, 3)))
    k = (band | border).astype(float)
    c = yel + (blk - yel) * k[:, None]
    # scuffs, darker on the yellow where it has been dropped
    sc = smooth(0.5, 0.7, nz(g, 300, 5, 2))
    return c + (C(0x9a7a18) - c) * (sc * 0.3 * (1 - k))[:, None]
paint(case, case_col, edge=0x8a8a84, per_face=True)
give(case, material('tm_case', grain=(400, 0.08), ao=(0.008, 0.6), wear=(0.54, 0.6, 0.35), surf='plastic'))

# the hub boss on the +z side: a steel disc with a cross-head screw; a raised logo bar
hub = lathe('hub', [(0, 0), (0.0175, 0), (0.0175, 0.0012), (0.016, 0.002), (0.0045, 0.002), (0.0038, 0.0034), (0.0, 0.0036)], 32)
xform(hub, M(T(-CW / 2, CH / 2, CT / 2 + 0.0003), RX(math.pi / 2)))
shade(hub, sharp=math.radians(40))
def hub_col(g, n):
    r = np.hypot(g[:, 0] + CW / 2, g[:, 1] - CH / 2)
    c = hexmix(0x9aa2aa, 0xc8cfd6, smooth(0.004, 0.016, r))
    slot = (np.minimum(np.abs(g[:, 0] + CW / 2), np.abs(g[:, 1] - CH / 2)) < 0.0007) & (r < 0.0036)
    c[slot] = srgb(0x2a2c30)
    return c
paint(hub, hub_col, edge=0xe8eef4)
give(hub, material('tm_hub', grain=(600, 0.06), ao=(0.004, 0.5), surf='steel'))

# the belt clip on the -z side: a sprung steel strip, screwed at the top, bent off the side and back in at its foot
clip_path = [(-CW * 0.62, CH - 0.004, -CT / 2 - 0.0012), (-CW * 0.62, CH - 0.018, -CT / 2 - 0.0028), (-CW * 0.62, CH * 0.45, -CT / 2 - 0.0042),
             (-CW * 0.62, CH * 0.22, -CT / 2 - 0.0036), (-CW * 0.62, CH * 0.14, -CT / 2 - 0.0016)]
clip = sweep('clip', clip_path, lambda t: [(a * 0.0068 * (1 - 0.15 * t), b * 0.0007) for (a, b) in rounded_poly(4, 1.0, 0.3, 2, rot=math.pi / 4)], n=28, up=(0, 0, -1))
screw = cyl('clipscrew', (-CW * 0.62, CH - 0.006, -CT / 2 - 0.0022), 0.0028, 0.0016, 16, axis='z')
clipj = join([clip, screw], 'clipj')
shade(clipj, sharp=math.radians(45))
paint(clipj, lambda g, n: hexmix(0x7c848c, 0xaab2ba, smooth(-0.5, 0.5, nz(g, 300, 7))), edge=0xdfe6ec)
give(clipj, material('tm_clip', grain=(600, 0.08), ao=(0.004, 0.5), wear=(0.53, 0.6, 0.6), surf='steel'))

# the lock slider on top at the front
lock = box('lock', (-0.016, CH + 0.0012, 0), (0.014, 0.004, 0.012), bevel=0.0012, segs=2)
for k in range(4):
    lock = join([lock, box('rib', (-0.021 + k * 0.0032, CH + 0.0034, 0), (0.0012, 0.0012, 0.010))], 'lock')
paint(lock, lambda g, n: C(0x161618, len(g)) + (C(0x3a3a3c) - C(0x161618)) * smooth(0.5, 1.0, n[:, 1])[:, None] * 0.4, edge=0x4a4a4e)
give(lock, material('tm_lock', grain=(800, 0.06), ao=(0.003, 0.6), surf='rubber'))

# the mouth plate: chrome round the slot
mouth = box('mouth', (-0.0009, 0.0064, 0), (0.0026, 0.0105, 0.031), bevel=0.0008, segs=2)
boolean(mouth, box('slot2', (-0.0009, 0.0062, 0), (0.01, 0.0042, 0.0272)))
paint(mouth, lambda g, n: C(0xd0d8de, len(g)), edge=0xffffff)
give(mouth, material('tm_mouth', grain=(800, 0.05), ao=(0.003, 0.6), surf='steel'))

# the blade: curved across (cupped), from inside the case, out and down onto the floor, 16 cm of it
BL0, BL1, BW = -0.012, 0.162, 0.0127
def blade_y(x, z):
    drop = 0.0062 - (0.0062 - 0.0013) * smooth(0.0, 0.035, x)
    return drop + 0.0021 * (z / BW) ** 2
rows = []
NXB, NZB = 140, 9
xs = np.linspace(BL0, BL1, NXB); zs = np.linspace(-BW, BW, NZB)
top = [[(x, blade_y(x, z) + 0.0002, z) for z in zs] for x in xs]
bot = [[(x, blade_y(x, z) - 0.0002, z) for z in zs] for x in xs]
rows = [t + b[::-1] for t, b in zip(top, bot)]
blade = grid_mesh('blade', rows, close_u=True, cap=True)
# its decal uv: x along the image, z across; everything but the top face off the image (transparent)
uvl = blade.data.uv_layers.new(name='decal')
nring = 2 * NZB
for poly in blade.data.polygons:
    for li in poly.loop_indices:
        vi = blade.data.loops[li].vertex_index
        if vi < NXB * nring:
            i, j = divmod(vi, nring)
            if j < NZB and poly.normal.z > 0.5:
                uvl.data[li].uv = ((xs[i] - 0.0) / 0.16, (BW - zs[j]) / (2 * BW))   # top of the print toward -z: upright seen from the front
                continue
        uvl.data[li].uv = (-1.0, -1.0)
# the print: mm ticks along both edges, cm numbers, every tenth red, on transparent (the yellow is painted)
IW, IH = 2048, 96
px = np.zeros((IH, IW, 4))
DIG = {'0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'],
       '3': ['111', '001', '111', '001', '111'], '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
       '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'], '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111']}
INK, RED = (0.02, 0.02, 0.02, 1), (0.75, 0.05, 0.03, 1)
for mm in range(0, 161):
    x = int(mm / 160 * (IW - 1))
    L = 0.42 if mm % 10 == 0 else 0.27 if mm % 5 == 0 else 0.15
    w = 3 if mm % 10 == 0 else 2
    for (y0, y1) in ((0, int(IH * L)), (IH - int(IH * L), IH)):
        px[y0:y1, max(0, x - w // 2):x - w // 2 + w] = INK
for cm in range(1, 17):
    s_ = str(cm); col = RED if cm % 10 == 0 else INK
    sc = 6; wdt = len(s_) * 4 * sc
    x0 = int(cm * 10 / 160 * (IW - 1)) - wdt - 6
    y0 = IH // 2 - 15
    for k, ch in enumerate(s_):
        for r_, row in enumerate(DIG[ch]):
            for c_, bit in enumerate(row):
                if bit == '1':
                    px[y0 + (4 - r_) * sc:y0 + (5 - r_) * sc, x0 + (k * 4 + c_) * sc:x0 + (k * 4 + c_ + 1) * sc] = col
decal = bpy.data.images.new('tape_print', IW, IH, alpha=True)
decal.colorspace_settings.name = 'sRGB'
decal.pixels.foreach_set(px.astype(np.float32).ravel())
decal.pack()
shade(blade)
paint(blade, lambda g, n: hexmix(0xf2c41a, 0xf8d64a, smooth(-0.5, 0.5, nz(g, 200, 8))) * np.where(n[:, 1] < -0.5, 0.75, 1.0)[:, None], edge=0xd8dee4)
give(blade, material('tm_blade', grain=(500, 0.06), ao=(0.003, 0.4), decal=decal, surf='paint'))

# the hook: a steel tab riveted on the end, folded down to the floor
hook = join([box('hk_top', (BL1 - 0.004, blade_y(BL1, 0) + 0.0008, 0), (0.012, 0.0008, 0.026), bevel=0.0003, segs=1),
             box('hk_down', (BL1 + 0.0018, blade_y(BL1, 0) - 0.0018, 0), (0.0009, 0.0062, 0.027), bevel=0.0003, segs=1)], 'hook')
rv = []
for z in (-0.0065, 0.0065):
    rv.append(lathe('hr', [(0, 0), (0.0019, 0), (0.0016, 0.0007), (0, 0.001)], 12, m=T(BL1 - 0.006, blade_y(BL1, z) + 0.0012, z)))
hook = join([hook] + rv, 'hook')
shade(hook, sharp=math.radians(40))
paint(hook, lambda g, n: hexmix(0x8a9098, 0xb8c0c8, smooth(-0.5, 0.5, nz(g, 600, 9))), edge=0xe6ecf2)
give(hook, material('tm_hook', grain=(800, 0.06), ao=(0.002, 0.5), wear=(0.53, 0.6, 0.5), surf='steel'))

m = join([case, hub, clipj, lock, mouth, blade, hook], 'main')
ground([m])
finish([m], 1024, 256, 'tape_measure')
