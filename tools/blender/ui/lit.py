"""
A MODEL UNDER REAL LIGHT (round 50): what is held up to the eyes (the watch, the map projector and their keys) is not a flat
picture of itself any more. Every part wears four pictures taken from the bake camera, side by side in one sheet:
  its bare colour | metal, roughness, what glows
  its true normal | light: red the lamp overhead with its soft shadows, green the room all round, blue its own screen
src/ui/kit/litMat.ts puts them together, with a reflection of the room that slides as the thing moves.
  relit('watch', [(part, objects, pivot)], e=0.24, k=5, screen=(cx, cy, w, h, z))
"""
from platekit import *
from platekit import _look, _render, _bk_grow
import platekit as pk, blkit as _bk

# under real light the colours are clean: no clouds, stains or tarnish painted over a face; wear stays at the edges and in the folds
for d_ in KIT.D.values(): d_['mottle'] = d_.get('mottle', 0) * 0.3; d_['stain'] = d_.get('stain', 0) * 0.3; d_['tarnish'] = None

def _mats(): return [m for m in bpy.data.materials if m.use_nodes and any(n.type == 'BSDF_PRINCIPLED' for n in m.node_tree.nodes)]
def _rewire(what):
    """every material shows one of its own inputs, or a white coat with its bumps; returns the way back"""
    back = []
    for m in _mats():
        nt = m.node_tree; N = nt.nodes; K = nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); new = []
        def nd(t, **kw):
            x = N.new(t); new.append(x)
            for k, v in kw.items(): setattr(x, k, v)
            return x
        def src(name, into):
            s = p.inputs[name]
            if s.links: K.new(s.links[0].from_socket, into)
            elif hasattr(into.default_value, '__len__') and hasattr(s.default_value, '__len__'): into.default_value = tuple(s.default_value)[:len(into.default_value)]
            else: into.default_value = s.default_value if not hasattr(into.default_value, '__len__') else (s.default_value,) * 3 + (1,)
        if what == 'light':
            q = nd('ShaderNodeBsdfDiffuse'); q.inputs['Color'].default_value = (0.8, 0.8, 0.8, 1)
            if p.inputs['Normal'].links: K.new(p.inputs['Normal'].links[0].from_socket, q.inputs['Normal'])
        else:
            q = nd('ShaderNodeEmission')
            if what == 'albedo': src('Base Color', q.inputs['Color'])
            elif what == 'surf':
                c = nd('ShaderNodeCombineColor'); src('Metallic', c.inputs[0]); src('Roughness', c.inputs[1]); c.inputs[2].default_value = min(1.0, p.inputs['Emission Strength'].default_value) if not p.inputs['Emission Strength'].links else 0; K.new(c.outputs[0], q.inputs['Color'])
            else:
                a = nd('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); a.inputs[1].default_value = (0.5, 0.5, 0.5); a.inputs[2].default_value = (0.5, 0.5, 0.5)
                if p.inputs['Normal'].links: K.new(p.inputs['Normal'].links[0].from_socket, a.inputs[0])
                else: g = nd('ShaderNodeNewGeometry'); K.new(g.outputs['Normal'], a.inputs[0])
                K.new(a.outputs[0], q.inputs['Color'])
        K.new(q.outputs[0], out.inputs['Surface']); back.append((nt, p, out, new))
    def undo():
        for nt, p, out, new in back:
            nt.links.new(p.outputs[0], out.inputs['Surface'])
            for x in new: nt.nodes.remove(x)
    return undo

def relit(name, groups, e=0.24, k=5.0, ss=2, width=1024, scale=0.001, screen=None, lspp=48, key=((-190, 390, 215), 190, 50)):
    c, s = math.cos(e), math.sin(e); every = [o for g in groups for o in g[1]]; sc = bpy.context.scene; box = []
    for o in every: o.visible_camera = False
    for g in groups:
        P = np.concatenate([get_co(o) for o in g[1]]); u = P[:, 0]; v = P[:, 1] * c - P[:, 2] * s; box.append((int(math.ceil((u.max() - u.min()) * k)) + 6, int(math.ceil((v.max() - v.min()) * k)) + 6, (u.max() + u.min()) / 2, (v.max() + v.min()) / 2))
    W = max(width, max(b[0] for b in box) + 8); at = {}; x = 8; y = 0; sh = 0
    for i in sorted(range(len(box)), key=lambda i: -box[i][1]):
        w, h = box[i][:2]
        if x + w > W: x = 0; y += sh; sh = 0
        at[i] = (x, y); x += w; sh = max(sh, h)
    H = int(math.ceil((y + sh) / 8) * 8); W = int(math.ceil(W / 8) * 8); S = np.zeros((H * 2, W * 2, 4), np.float32); S[..., 3] = 1; S[H:, :W, :3] = 0.5; S[:H, W:, 1] = 0.8; mask = {}
    # the lamps of the light picture: one colour each, so that one render holds all three
    suns = [o for o in bpy.data.objects if o.type == 'LIGHT']; bg = sc.world.node_tree.nodes['Background']; keep = [l.from_socket for l in bg.inputs[1].links] + [l.from_socket for l in bg.inputs[0].links]
    def lamps(on):
        for o in suns: o.hide_render = on
        nt = sc.world.node_tree
        if on:
            for q in (0, 1):
                for l in list(bg.inputs[q].links): nt.links.remove(l)
            bg.inputs[0].default_value = (0, 1, 0, 1); bg.inputs[1].default_value = 1.0
        elif keep: nt.links.new(keep[0], bg.inputs[1]); bg.inputs[0].default_value = (0.86, 0.93, 1.0, 1)
    p, lw, lh = key; ld = bpy.data.lights.new('lamp_', 'AREA'); ld.shape = 'RECTANGLE'; ld.size = lw; ld.size_y = lh; ld.energy = 2.2e6; ld.color = (1, 0, 0); ko = link(bpy.data.objects.new('lamp_', ld)); ko.location = V(*p); ko.rotation_euler = (-Vector((p[0], -p[2], p[1]))).to_track_quat('-Z', 'Y').to_euler(); ko.hide_render = True; glow = None
    if screen:
        cx, cy, w, h, z = screen; me = bpy.data.meshes.new('scr'); me.from_pydata([V(cx + a * w / 2, cy + b * h / 2, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [], [(0, 1, 2, 3)]); glow = link(bpy.data.objects.new('scr_', me)); m = bpy.data.materials.new('scr_'); m.use_nodes = True; m.node_tree.nodes.clear(); q = m.node_tree.nodes.new('ShaderNodeEmission'); q.inputs[0].default_value = (0, 0, 1, 1); q.inputs[1].default_value = 3.0; o_ = m.node_tree.nodes.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(q.outputs[0], o_.inputs[0]); me.materials.append(m); glow.visible_camera = False; glow.hide_render = True
    spp = sc.cycles.samples; bn = sc.cycles.diffuse_bounces, sc.cycles.max_bounces
    def shoot(g, i, qs, sp, depth='8', raw=True, dn=True):
        w, h, cu, cv = box[i]
        for o in g[1]: o.visible_camera = True
        _look(w, h, qs, cu, cv, e, k); sc.cycles.samples = sp; sc.cycles.use_denoising = dn; sc.view_settings.view_transform = 'Raw' if raw else 'Standard'
        a = shrink(_render(depth), w, h) if qs > 1 else _render(depth)
        for o in g[1]: o.visible_camera = False
        return a
    def lay(i, tile, rgb, m):
        w, h = box[i][:2]; X, Y = at[i]; ty, tx = divmod(tile, 2); q = _bk._dilate(np.clip(rgb, 0, 1).astype(np.float32), m, 8); S[ty * H + Y:ty * H + Y + h, tx * W + X:tx * W + X + w, :3] = q
    for tile, what in enumerate(('albedo', 'surf', 'normal')):
        undo = _rewire(what)
        for i, g in enumerate(groups): a = shoot(g, i, ss, 4, raw=what != 'albedo', dn=False); m = a[..., 3] > 0.4; mask[i] = m; lay(i, tile, a[..., :3], m)
        undo(); print('[relit] %s %s' % (name, what), flush=True)
    undo = _rewire('light'); lamps(True); ko.hide_render = False; sc.cycles.diffuse_bounces = 3; sc.cycles.max_bounces = 4; L = []
    if glow: glow.hide_render = False
    for i, g in enumerate(groups): L.append(shoot(g, i, 1, lspp)[..., :3]); print('[relit] %s light %s' % (name, g[0]), flush=True)
    undo(); lamps(False); ko.hide_render = True
    if glow: glow.hide_render = True
    sc.cycles.samples = spp; sc.cycles.diffuse_bounces, sc.cycles.max_bounces = bn; sc.view_settings.view_transform = 'Standard'
    top = np.array([np.percentile(np.concatenate([l[..., q][mask[i]] for i, l in enumerate(L)]), pc) for q, pc in ((0, 88), (1, 97), (2, 99.0))]); print('[relit] light', top.round(3), flush=True)
    for i, l in enumerate(L): lay(i, 3, np.sqrt(np.clip(l / np.maximum(top, 1e-3), 0, 2) / 2), mask[i])
    S[:8, :8, :3] = 0.02; S[H:H + 8, W:W + 8, :3] = 0.1
    im = bpy.data.images.new(name + '_px', W * 2, H * 2, alpha=False); im.colorspace_settings.name = 'sRGB'; im.pixels.foreach_set(S[::-1].ravel()); im.pack()
    mt = bpy.data.materials.new(name + '_lit'); mt.use_nodes = True; tn = mt.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = im; tn.interpolation = 'Closest'; mt.node_tree.links.new(tn.outputs['Color'], next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color']); out = []
    if os.environ.get('LIT_DUMP'): Image.fromarray((np.clip(S[..., :3], 0, 1) * 255).astype(np.uint8)).save(os.environ['LIT_DUMP'])
    for i, g in enumerate(groups):
        o = join(g[1], g[0]) if len(g[1]) > 1 else g[1][0]; o.name = o.data.name = g[0]; w, h, cu, cv = box[i]; ax, ay = at[i]; me = o.data
        for l in list(me.uv_layers): me.uv_layers.remove(l)
        uv = me.uv_layers.new(name='UVMap'); G = get_co(o); fu = (G[:, 0] - cu) * k + w / 2; fv = h / 2 - ((G[:, 1] * c - G[:, 2] * s) - cv) * k
        for p in me.polygons:
            face = p.normal.z * s - p.normal.y * c
            for li in p.loop_indices: j = me.loops[li].vertex_index; uv.data[li].uv = ((ax + fu[j]) / W / 2, 1 - (ay + fv[j]) / H / 2) if face > 0.03 else (1.5 / W, 1 - 1.5 / H)
        me.materials.clear(); me.materials.append(mt); px, py, pz = g[2] if len(g) > 2 and g[2] else (0, 0, 0); set_co(o, (G - [px, py, pz]) * scale); o.visible_camera = True; out.append(o)
    export(out, W); print('[relit] %s: %d x %d, %d tris' % (name, W * 2, H * 2, sum(tris(o) for o in out)), flush=True)
