"""
THE MAP'S MARKERS (round 50): the objects of the icon set as shapes for light to be drawn on (src/ui/map/marker.ts): low,
hard-edged meshes with no picture. A corner's uv says what it is: u 1 = this part burns in the mark's own colour (the door's
leaf, the flag's cloth, the pin's head), v = how bright the part is. 40 tall, standing on 0, x right, y up.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
import blkit as _bk
reset(4)
from iconset import I
OWN = {'door': ('red', 'yel'), 'base': ('rlampw', 'rply'), 'flag': ('yel', 'red'), 'pin': ('rtapep', 'rpaintp'), 'coin': ('*',), 'siren': ('red', 'glowr'), 'bolt': ('*',), 'radio': ('yel', 'glowg', 'glowr', 'red'), 'key': ('*',), 'skull': ('*',)}; out = []
for n, own in OWN.items():
    obs = [o for o in I[n]() if o is not None]; bpy.context.view_layer.update(); L = []
    for o in obs:
        m = o.data.materials[0] if o.data.materials else None; h = m.get('hex', 0x888888) if m else 0x888888; r, g, b = ((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255); mn = m.name.split('.')[0][2:] if m else ''; a = 1.0 if '*' in own or mn in own else 0.0; lu = 0.45 + 0.55 * min(1.0, 0.3 * r + 0.59 * g + 0.11 * b + 0.25); L.append((o, a, lu)); decimate(o, max(60, min(500, int(tris(o) * 0.12))))
    G = np.concatenate([get_co(o) for o, _, _ in L]); lo, hi = G.min(0), G.max(0); s = 40 / max(hi[1] - lo[1], (hi[0] - lo[0]) * 0.8)
    for o, a, lu in L:
        set_co(o, (get_co(o) - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s * 0.001); me = o.data
        for l in list(me.uv_layers): me.uv_layers.remove(l)
        uv = me.uv_layers.new(name='UVMap')
        for q in uv.data: q.uv = (a, 1 - lu)
        me.materials.clear()
    j = join([o for o, _, _ in L], n); j.name = j.data.name = n; out.append(j)
im = bpy.data.images.new('holo_px', 8, 8); im.pack(); mt = bpy.data.materials.new('holo_baked'); mt.use_nodes = True; tn = mt.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = im; mt.node_tree.links.new(tn.outputs['Color'], next(q for q in mt.node_tree.nodes if q.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
for o in out: o.data.materials.append(mt)
export(out, 8); print('[holo]', sum(tris(o) for o in out), 'tris')
