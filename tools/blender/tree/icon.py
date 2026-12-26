# THE SKILL TREE'S OWN ICON (round 43): one small tree in its clay pot (Poly Haven potted_plant_01, CC0), thinned piece by
# piece, a colour a facet, for the menus' little 3D icons; and the same thing photographed at 32 pixels, at rest, hot and
# pressed, for the keys that are pixel art. Its crown is made fuller and its pot smaller, so that it reads as a tree at 20 pixels.
#   python icon.py <potted_plant_01.gltf> <out .ts>
import bpy, sys, math, io, base64, os, tempfile
import numpy as np
from mathutils import Matrix, Vector, Euler
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; SHOT = os.path.join(tempfile.mkdtemp(), 'icon.png'); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); ms = [o for o in bpy.data.objects if o.type == 'MESH']
tex = {}
def px(m):
    if m.name in tex: return tex[m.name]
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); l = b.inputs['Base Color'].links[0].from_node
    while l.type != 'TEX_IMAGE': l = l.inputs[0].links[0].from_node if l.inputs[0].is_linked else next(i for i in l.inputs if i.is_linked).links[0].from_node
    i = l.image; a = np.array(i.pixels[:], dtype=np.float32).reshape(i.size[1], i.size[0], 4); tex[m.name] = a; return a
P, I, C, n0 = [], [], [], 0
for o in sorted(ms, key=lambda o: -max(o.dimensions)):
    lv = 'leaves' in o.data.materials[0].name; n = len(o.data.polygons); o.data = o.data.copy(); o.data.transform(o.matrix_world); o.matrix_world = Matrix(); up = 'leaves' in o.name or 'stem' in o.name; o.data.transform(Matrix.Translation((0, 0, .425)) @ Matrix.Diagonal((1.3, 1.3, 1.12, 1)) @ Matrix.Translation((0, 0, -.53)) if up else Matrix.Diagonal((.84, .84, .80, 1))); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    hi = o.data.copy(); goal = 2300 if lv else {7008: 260, 56878: 200, 5440: 420}.get(n, 300)
    l = o.copy(); l.data = o.data.copy(); bpy.context.collection.objects.link(l); bpy.context.view_layer.objects.active = l; bpy.ops.object.select_all(action='DESELECT'); l.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.0002); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
    m = l.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, goal / len(l.data.polygons)); bpy.ops.object.modifier_apply(modifier='d'); l.data.calc_loop_triangles(); uv = l.data.uv_layers[0].data; a = px(o.data.materials[0]); h, w = a.shape[:2]
    for t in l.data.loop_triangles:
        u = sum((uv[i].uv for i in t.loops), Vector((0, 0))) / 3; x, y = int((u.x % 1) * w), int((u.y % 1) * h); q = a[max(0, y - 6):y + 7, max(0, x - 6):x + 7].reshape(-1, 4); q = q[q[:, 3] > .5] if (q[:, 3] > .5).any() else q; C.append(q[:, :3].mean(0)); I.append([n0 + i for i in t.vertices])
    P += [v.co[:] for v in l.data.vertices]; n0 += len(l.data.vertices); print(o.name, n, '->', len(l.data.polygons)); bpy.data.objects.remove(l)
P = np.array(P)[:, [0, 2, 1]] * [1, 1, -1]; lo, hi_ = P.min(0), P.max(0); P = (P - (lo + hi_) / 2) / (hi_[1] - lo[1]) * 2 * [1.24, 1, 1.24]; P[:, [0, 2]] = np.clip(P[:, [0, 2]], -1, 1); C = np.array(C); C = np.clip(C * 1.5 + .02, 0, 1); C = np.where(C <= .0031308, C * 12.92, 1.055 * np.maximum(C, 1e-6) ** (1 / 2.4) - .055); g = C @ [.3, .59, .11]; C = np.clip(g[:, None] + (C - g[:, None]) * 1.7, 0, 1)
im = Image.fromarray((C[None] * 255).astype(np.uint8), 'RGB').quantize(48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE); pal = im.getpalette()[:144]; ci = np.array(im).reshape(-1).astype(np.uint8)
# the photographs
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = sc.render.resolution_y = 256
W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.7, .75, .8, 1); W.node_tree.nodes['Background'].inputs[1].default_value = 1.0
b = [o for o in bpy.data.objects if o.type == 'MESH']; co = np.array([v.co[:] for o in b for v in o.data.vertices]); lo, hi_ = co.min(0), co.max(0); mid = Vector((lo + hi_) / 2); size = (hi_ - lo).max()
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = size * 1.2; cam.rotation_euler = Euler((math.radians(80), 0, 0)); cam.location = mid + Matrix.Rotation(math.radians(80), 3, 'X') @ Vector((0, 0, size * 4))
s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); bpy.context.collection.objects.link(s); s.rotation_euler = (math.radians(48), math.radians(-34), 0); s.data.color = (1, .92, .78); fr = []
for e, roll, y in ((4.2, 0, 0), (6.4, -7, -1), (3.2, 4, 1)):
    s.data.energy = e; sc.render.filepath = SHOT; bpy.ops.render.render(write_still=True); f = Image.open(SHOT).convert('RGBA').rotate(roll, Image.BICUBIC); a = np.array(f).astype(np.float32) / 255; a[..., :3] *= a[..., 3:]; a = a.reshape(32, 8, 32, 8, 4).mean((1, 3)); al = a[..., 3]; c = np.clip(a[..., :3] / np.maximum(al[..., None], .01) * 1.12, 0, 1); on = al > .34; o = np.zeros((32, 32, 4), np.uint8); ring = np.zeros_like(on)
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)): ring |= np.roll(on, (dy, dx), (0, 1))
    o[ring & ~on] = (20, 14, 8, 255); o[on, :3] = (c[on] * 255); o[on, 3] = 255; fr.append(np.roll(o, y, 0))
sh = Image.fromarray(np.concatenate(fr), 'RGBA'); q = sh.quantize(40, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE); bf = io.BytesIO(); q.save(bf, 'PNG', optimize=True)
B = lambda a: base64.b64encode(a.tobytes()).decode()
open(out, 'w').write("// GENERATED by tools/blender/tree/icon.py: the skill tree's icon, a small tree in its pot (Poly Haven potted_plant_01, CC0).\n/** its points (bytes, height -127..127), its facets, a colour a facet, the colours */\nexport const TREE_P = '%s';\nexport const TREE_I = '%s';\nexport const TREE_C = '%s';\nexport const TREE_PAL = %s;\n/** 32 x 96: at rest, hot, pressed */\nexport const TREE_PIX = 'data:image/png;base64,%s';\n" % (B(np.clip(np.round(P * 127), -127, 127).astype(np.int8)), B(np.array(I).astype('<u2')), B(ci), [pal[i] << 16 | pal[i + 1] << 8 | pal[i + 2] for i in range(0, 144, 3)], base64.b64encode(bf.getvalue()).decode())); print(len(P), len(I), len(bf.getvalue()))
