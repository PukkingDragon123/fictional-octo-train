"""
THE PACK'S WINDOW, out of the same metal as the organ machine (./organ.py: its kit), drawn like the icons (./stylepass.py): a grey steel
cabinet with black bays and bolted octagonal sockets. The pack standing in it is ./packreal.py's. One unit is one pixel.
  WHAT=tray|chest OUT=<dir> python packui.py ; OUT=<dir> python3 packui_pack.py
A cabinet is cut across in three: its head, one row of 54 that repeats, its foot.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); WHAT = os.environ.get('WHAT', 'tray'); HD, FT = (32, 12) if WHAT == 'tray' else (92, 36)
WH = (294, HD + 108 + FT)
exec(open(os.path.join(HERE, 'organ.py')).read().split('# ------------------------------------------------------------------------------------------------ the bench')[0].replace('W, H = 304, 130', 'W, H = WH').replace("'/tmp/organ'", "'/tmp/packui'"))
CAN = lit('can', (0.3, 0.05), (5, 0.5), 0.85, wear=(0.51, 0.57, 0.5)); BRASS = 0xb8822c
EVEN = lit('even', (0.12, 0.0), (6, 0.0), 0.6)
def iron(h=0x2e3438, rust=0.0, sd=1): return lambda g, n: C(h, len(g))      # one flat coat each: stylepass.py draws the light, so there is never a patch
def brs(h=0xb8862c, sd=3): return lambda g, n: C(h, len(g))
_put = put
def put(o, mat, col, i=None, edge=None, sharp=None): st = mat in (IRON, STL, BRSS); return _put(o, EVEN if st else mat, col, i, None if st else edge, None if st else sharp)   # (worn-edge paint comes out as patches on flat steel)
def up(x, y, z, prof, col, mat=STL, segs=14, i=None, edge=0xe0e8ea, sharp=0.5, m=None):
    o = lathe('up', prof, segs); xform(o, M(T(*X(x, y, z)), m if m is not None else np.eye(4))); return put(o, mat, col, i, edge, sharp)
FACE = RX(math.pi / 2)
def octo(cx, cy, r, c): return boxp(cx - r, cy - r, cx + r, cy + r, c)
def cloth(h, sd=2):
    def f(g, n): c = tnt(h, g, 0.6, 0.05, sd); c = mix_(c, 0xa8b4b6, smooth(0.4, 1.0, n[:, 1]) * 0.30); return mix_(c, 0x0e1012, smooth(0.0, -0.9, n[:, 1]) * 0.5)
    return f
if WHAT in ('tray', 'chest'):
    y1 = FT + 108; SO = [(12 + 27 + 54 * k, FT + 27 + 54 * r) for r in range(2) for k in range(5)]; bay = boxp(13, y1 + 5, W - 13, H - 7, 2) if WHAT == 'tray' else boxp(100, y1 + 16, W - 14, H - 16, 3); holes = [octo(x, y, 24.5, 7) for x, y in SO] + [bay]
    if WHAT == 'chest': holes += [boxp(70, 9, W - 70, 29, 3)]
    plate(boxp(2, 2, W - 2, H - 2, 7), -10, 0, 0x6c6f6a, 1.4, holes, sd=6, rust=0.15)
    put(slab('bk', [X(*p)[:2] for p in boxp(6, 6, W - 6, H - 6)], -12, -9, VOID, 0), VOID, 0x33373a)
    for k, (x, y) in enumerate(SO): put(slab('bz', [X(*p)[:2] for p in octo(x, y, 25.4, 7.6)], -1.0, 2.2, STL, 1.0, [([X(*p)[:2] for p in octo(x, y, 21.8, 5.6)], None)], 2), STL, iron(0x969c9a), None, 0xe0e8ea, 0.5)
    for x in (12 + 54 * k for k in range(6)):
        for y in (FT, FT + 54, FT + 108): bolt(min(max(x, 7), W - 7), y, 0.2, 1.7)
    b = [p for p in bay]; bx0, by0, bx1, by1 = min(p[0] for p in b), min(p[1] for p in b), max(p[0] for p in b), max(p[1] for p in b)
    for x in (bx0 + 1.5, bx1 - 1.5): put(slab('cap', [X(*p)[:2] for p in boxp(x - 3, by0 - 1.5, x + 3, by1 + 1.5, 1.4)], -1, 2.6, BRSS, 0.8), BRSS, brs(sd=int(x)), None, 0xffe6a0, 0.5)
    if WHAT == 'chest':
        for x in (70, W - 70): put(slab('cap', [X(*p)[:2] for p in boxp(x - 3, 7.5, x + 3, 30.5, 1.4)], -1, 2.6, BRSS, 0.8), BRSS, brs(sd=int(x)), None, 0xffe6a0, 0.5)
        for s in (0, 1):
            for k in range(5): x = 18 + k * 8 if not s else W - 18 - k * 8; put(slab('gr', [X(*p)[:2] for p in boxp(x - 1.8, 10, x + 1.8, 28, 1)], -0.4, 0.6, VOID, 0.1), VOID, 0x0c0e0f)
        o = slab('dk', [X(*p)[:2] for p in boxp(9, y1 + 5, 95, y1 + 12)], -9, 9, IRON, 0.9); put(o, IRON, iron(0x8a908e), None, 0xc4ced0, 0.5); [bolt(x, y1 + 8.5, 9, 1.4) for x in (14, 34, 70, 90)]
# the paint without its light (the light is drawn by stylepass.py): plain white from everywhere, the folds a little darker
[bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects) if o.type == 'LIGHT']; bg = sc.world.node_tree; [bg.links.remove(l) for k in (0, 1) for l in list(bg.nodes['Background'].inputs[k].links)]; bg.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); bg.nodes['Background'].inputs[1].default_value = 1.0
for m in bpy.data.materials:      # no shading at all, only the paint
    nt = m.node_tree; em = next((n for n in nt.nodes if n.type == 'EMISSION'), None) if nt else None; out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None) if nt else None
    if em and out: nt.links.new(em.outputs[0], out.inputs['Surface'])
exec(open(os.path.join(HERE, 'passmats.py')).read())
NM, IM = normal_mat(), index_mat(); camera(W, H, SS, el=0.30); vl = bpy.context.view_layer
from platekit import _render
exec('def shot' + open(os.path.join(HERE, 'organ.py')).read().split('def shot')[1].split('from platekit')[0])
shot(WHAT); print('done', WHAT)
