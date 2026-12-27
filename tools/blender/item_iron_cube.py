"""
item_iron_cube: the Meridian field pack (on the ground, in the hands, on the unit's back). A real finished rucksack, "Tactical Backpack 1T" by yronthal
(sketchfab.com, CC BY 4.0: tools/blender/src/field_pack.glb), dyed the Institute's dark slate with an ochre roll, cut to low poly and drawn in the game's pixels.
Stands on the floor, its pouches to +z.
"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *
from blkit import _blur, _dilate
reset(24)
bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'field_pack.glb')); bpy.context.view_layer.update()
ms = [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.vertices) > 3]
for o in ms: mw = o.matrix_world.copy(); o.parent = None; o.modifiers.clear(); o.data = o.data.copy(); o.data.transform(mw); o.matrix_world.identity()
[bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects) if o not in ms]
ob = join(ms, 'main') if len(ms) > 1 else ms[0]; ob.name = 'main'
g = get_co(ob); lo, hi = g.min(0), g.max(0); k = 0.50 / (hi[1] - lo[1]); g = (g - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * k; set_co(ob, g); ob.data.update()
roll = np.where(((g[:, 1] / 0.50 > 0.868) & (g[:, 2] > -0.055))[:, None], [2.1, 1.42, 0.52], [1.0, 1.0, 1.0]); _a = ob.data.attributes.new('dye', 'FLOAT_COLOR', 'POINT'); _a.data.foreach_set('color', np.c_[roll, np.ones(len(g))].astype(np.float32).ravel())
for m in {m for m in ob.data.materials if m}:
    nt = m.node_tree; N, Lk = nt.nodes, nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); src = p.inputs['Base Color'].links[0].from_socket if p.inputs['Base Color'].links else None; out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
    hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = 0.30; hs.inputs['Value'].default_value = 1.25
    if src: Lk.new(src, hs.inputs['Color'])
    def mul(a, b):
        v = N.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY'; Lk.new(a, v.inputs[0])
        if hasattr(b, 'links'): Lk.new(b, v.inputs[1])
        else: v.inputs[1].default_value = b
        return v.outputs[0]
    at = N.new('ShaderNodeVertexColor'); at.layer_name = 'dye'; ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 0.05; r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = 0.35; Lk.new(ao.outputs['AO'], r.inputs['Value'])
    c = mul(mul(mul(hs.outputs[0], (0.82, 0.98, 1.16)), at.outputs[0]), r.outputs[0]); em = N.new('ShaderNodeEmission'); Lk.new(c, em.inputs['Color']); Lk.new(em.outputs[0], out.inputs['Surface']); m['surf_'] = SURF['cloth']
# its own clean uv layout is kept: the dyed paint and its soft shade are baked into it, brought down to the game's texels and drawn in the pack's few tones
# (ui/texpass.py: the same canvas and ochre as its picture in the inventory)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui')); import texpass as X
ob.data.uv_layers[0].name = 'UVMap'; BIG, N_ = 1024, int(os.environ.get('TEX', 256)); q = BIG // N_
img = bpy.data.images.new('big', BIG, BIG, alpha=True); img.colorspace_settings.name = 'sRGB'; img.pixels.foreach_set(np.zeros(BIG * BIG * 4, np.float32))
for m in ob.data.materials: tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; m.node_tree.nodes.active = tn
activate(ob); bpy.ops.object.bake(type='EMIT', margin=0, use_clear=False); px = np.empty(BIG * BIG * 4, np.float32); img.pixels.foreach_get(px); b = px.reshape(N_, q, N_, q, 4).transpose(0, 2, 1, 3, 4).reshape(N_, N_, q * q, 4)
a = b[..., 3]; cov = a.mean(-1) > 0.12; c = np.clip((b[..., :3] * a[..., None]).sum(2) / np.maximum(1e-6, a.sum(-1))[..., None], 0, 1); l = (c * X.LW).sum(-1); near = _blur(l, cov, 5); med = np.median(l[cov]); sd = float(np.std(l[cov])) + 1e-6
yy, xx = np.mgrid[0:N_, 0:N_]; D = np.tile(X.B4, (N_ // 4, N_ // 4)); yellow = _blur(c[..., 0] - c[..., 2], cov, 1) > 0.07; tag = ~yellow & (_blur(l, cov, 1) > med + 3.2 * sd)
t = 3.1 + np.clip((l - near) / 0.045, -2, 1.7) + np.clip((near - med) / sd, -1.5, 1.2) * 0.7 + ((xx + yy) % 2 - 0.5) * 0.22 + D * 0.3
o = X.CANVAS[np.clip(np.round(t), 0, 6).astype(int)]; o[yellow] = X.OCHRE[np.clip(np.round(t + 0.3), 0, 5).astype(int)][yellow]; o[tag] = X.CANVAS[5]; u0, u1, v0, v1 = (int(round(k * N_)) for k in (0.760, 0.802, 0.328, 0.456)); o[v0:v1, u0:u1] = X.LEATH[1]; o[v0 + 1:v1 - 1, u0 + 1:u1 - 1] = X.LEATH[3]; o[v0 + 1:v1 - 1, u0 + 1] = X.LEATH[2]      # (the name patch: a blank leather tab)
o = _dilate(o, cov, 4)
fin = bpy.data.images.new('item_iron_cube_albedo', N_, N_, alpha=False); fin.colorspace_settings.name = 'sRGB'; fin.pixels.foreach_set(np.concatenate([o, np.ones((N_, N_, 1))], -1).astype(np.float32).ravel()); fin.pack()
bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0004); bm.to_mesh(ob.data); bm.free()
decimate(ob, int(os.environ.get('POLY', 2600))); shade(ob, sharp=0.7); ob.data.attributes.remove(ob.data.attributes['dye']); finalize([ob], fin, 'item_iron_cube'); export([ob], N_)
f = args()['meta']
if f: d = json.load(open(f)); d['credit'] = '"Tactical Backpack 1T" by yronthal (sketchfab.com), CC BY 4.0, changed'; json.dump(d, open(f, 'w'))
