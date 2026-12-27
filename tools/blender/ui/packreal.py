"""
THE UNIT'S FIELD PACK from a real, finished model, dyed the Institute's slate; ./packui_pack.py draws it (stylepass.py).
  SRC=../src/field_pack.glb NAME=pack YAW=-0.79,-0.4,-0.01,0.38 OUT=<dir> python packreal.py ; OUT=<dir> python3 packui_pack.py
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); N_ = int(os.environ.get('SIZE', 92)); WH = (N_, N_); YAWS = [float(q) for q in os.environ.get('YAW', '-0.4').split(',')]; NAME = os.environ.get('NAME', 'pack')
exec(open(os.path.join(HERE, 'organ.py')).read().split('# ------------------------------------------------------------------------------------------------ the bench')[0].replace('W, H = 304, 130', 'W, H = WH').replace("'/tmp/organ'", "'/tmp/packui'"))
DYE = [float(q) for q in os.environ.get('DYE', '0.35,0.88,1.02,1.16,3.0').split(',')]      # saturation kept, then red, green, blue, and the gain
def dye(m):
    if not m or not m.use_nodes: return
    nt = m.node_tree
    for p in [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED']:
        s = p.inputs['Base Color']; hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = DYE[0]; hs.inputs['Value'].default_value = DYE[4]; mx = nt.nodes.new('ShaderNodeVectorMath'); mx.operation = 'MULTIPLY'; mx.inputs[1].default_value = DYE[1:4]
        if s.links: nt.links.new(s.links[0].from_socket, hs.inputs['Color'])
        else: hs.inputs['Color'].default_value = s.default_value[:]
        at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'dye'; m2 = nt.nodes.new('ShaderNodeVectorMath'); m2.operation = 'MULTIPLY'; nt.links.new(hs.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[0], m2.inputs[0]); nt.links.new(at.outputs[0], m2.inputs[1]); nt.links.new(m2.outputs[0], s)
        for k, v in (('Metallic', 0.0), ('Roughness', 0.75)):
            q = p.inputs[k]
            for l in list(q.links): nt.links.remove(l)
            q.default_value = v
b = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.environ['SRC']); new = [o for o in bpy.data.objects if o not in b]; bpy.context.view_layer.update(); ms = [o for o in new if o.type == 'MESH' and len(o.data.vertices) > 3]; A = []
for o in ms: mw = o.matrix_world.copy(); o.parent = None; o.modifiers.clear(); o.data = o.data.copy(); o.data.transform(mw); o.matrix_world.identity(); A.append(get_co(o)); print('[part]', o.name[:40], len(o.data.vertices), [round(float(v), 2) for v in np.ptp(A[-1], 0)])
skip = [q for q in os.environ.get('SKIP', '').split(',') if q]; keep = [k for k, o in enumerate(ms) if not any(q in o.name for q in skip)]; [setattr(o, 'hide_render', True) for k, o in enumerate(ms) if k not in keep]; ms, A = [ms[k] for k in keep], [A[k] for k in keep]
P = np.concatenate(A); lo, hi = P.min(0), P.max(0); c = (lo + hi) / 2; [dye(m) for m in {m for o in ms for m in o.data.materials}]
ROLL = float(os.environ.get('ROLL', 0.868)); RC = [float(q) for q in os.environ.get('RC', '2.2,1.45,0.5').split(',')]     # the roll strapped on top is cut from the yellow of the suit
for o, q in zip(ms, A):
    k = np.ones((len(q), 4), np.float32); k[(q[:, 1] - lo[1]) / (hi[1] - lo[1]) > ROLL, :3] = RC; l = o.data.color_attributes.new('dye', 'FLOAT_COLOR', 'POINT'); l.data.foreach_set('color', k.ravel())
for o in ms: num(o, i=nid())
# the paint without its light (the light is drawn by stylepass.py): plain white from everywhere, the folds a little darker
[bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects) if o.type == 'LIGHT']; bg = sc.world.node_tree; [bg.links.remove(l) for k in (0, 1) for l in list(bg.nodes['Background'].inputs[k].links)]; bg.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); bg.nodes['Background'].inputs[1].default_value = 1.0
exec(open(os.path.join(HERE, 'passmats.py')).read())
NM, IM = normal_mat(), index_mat(); camera(W, H, SS, el=0.30); vl = bpy.context.view_layer
from platekit import _render
exec('def shot' + open(os.path.join(HERE, 'organ.py')).read().split('def shot')[1].split('from platekit')[0])
base = [q - c for q in A]
for j, yaw in enumerate(YAWS):
    g = np.concatenate(base); x = g[:, 0] * math.cos(yaw) + g[:, 2] * math.sin(yaw); z = -g[:, 0] * math.sin(yaw) + g[:, 2] * math.cos(yaw); y = g[:, 1] + 0.31 * -z; k = (N_ - 3) / max(np.ptp(x), np.ptp(y)); off = (-(x.max() + x.min()) / 2 * k, -(y.max() + y.min()) / 2 * k)
    for o, q in zip(ms, base): X_ = q[:, 0] * math.cos(yaw) + q[:, 2] * math.sin(yaw); Z_ = -q[:, 0] * math.sin(yaw) + q[:, 2] * math.cos(yaw); set_co(o, np.stack([X_ * k + off[0], q[:, 1] * k + off[1], Z_ * k], 1)); o.data.update()
    shot(f'{NAME}{j}' if len(YAWS) > 1 else NAME)
