"""
THE HALL'S KIT: how a thing for the control hall is made. Blender axes, metres: x right, z up, its front towards -y (the
game turns that into y up, front towards +z). A thing is modelled clean (bevelled boxes, turned and swept parts, instrument
faces painted at four pixels to the centimetre), dressed in photographed surfaces (Poly Haven, CC0) recoloured and worn at
its edges, unwrapped, and baked by Cycles into one small picture of few colours; a second one holds what glows, its polish
and its metal. finish() leaves <work>/<name>.npz for pack.py and room.py.
"""
import bpy, bmesh, math, os, io, json, re, sys
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont
PI = math.pi
SRC, WORK = os.environ.get('HALL_SRC', '/tmp/limbo-hall-src'), os.environ.get('HALL_WORK', '/tmp/limbo-hall-work'); os.makedirs(WORK, exist_ok=True)
lin = lambda c: tuple(((q / 255) / 12.92 if q / 255 <= .04045 else ((q / 255 + .055) / 1.055) ** 2.4) for q in ((c >> 16) & 255, (c >> 8) & 255, c & 255))
rad = math.radians

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 1; s.cycles.use_denoising = False; s.render.bake.margin = 0; return s

# ------------------------------------------------------------------ surfaces
_avg = {}
def avg(tex):
    if tex not in _avg: a = np.asarray(Image.open(f'{SRC}/tex/{tex}/diff.jpg').convert('RGB').resize((64, 64)), np.float32) / 255; _avg[tex] = float((np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4) @ np.array([.2126, .7152, .0722])).mean())
    return _avg[tex]
_n = [0]
def mat(tex, base=None, span=1.0, con=1.0, rough=(0.5, 0.7), metal=0.0, chip=None, chips=0.5, cw=0.006, grime=0.5, glow=None, own=0.0, streak=0.0, ao=0.12, img=None, em=None):
    """tex: the photographed surface (its light and dark, laid on from all sides, `span` metres to a square); base: its colour (none: its own);
    chip: what shows through worn edges; glow: it gives light of its own colour; img / em: a painted face (and its lit parts) laid by UV"""
    _n[0] += 1; m = bpy.data.materials.new(f'm{_n[0]}'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links.new
    for q in list(N): N.remove(q)
    def nd(t, **k):
        x = N.new(t)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def put(s, v):
        if hasattr(v, 'links'): L(v, s)
        else: s.default_value = v
    def ma(op, a, b=0.0, c=None, cl=False):
        x = nd('ShaderNodeMath', operation=op, use_clamp=cl); put(x.inputs[0], a); put(x.inputs[1], b)
        if c is not None: put(x.inputs[2], c)
        return x.outputs[0]
    def mr(v, lo, hi, a=0.0, b=1.0): x = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); put(x.inputs['Value'], v); x.inputs['From Min'].default_value = lo; x.inputs['From Max'].default_value = hi; x.inputs['To Min'].default_value = a; x.inputs['To Max'].default_value = b; return x.outputs[0]
    def mix(a, b, t, mode='MIX'): x = nd('ShaderNodeMix', data_type='RGBA', blend_type=mode); put(x.inputs[0], t); put(x.inputs[6], a); put(x.inputs[7], b); return x.outputs[2]
    tc = nd('ShaderNodeTexCoord').outputs['Object']; mp = nd('ShaderNodeMapping'); L(tc, mp.inputs[0]); mp.inputs['Scale'].default_value = (1 / span,) * 3; mp.inputs['Location'].default_value = (_n[0] * .371, _n[0] * .713, _n[0] * .157)
    def ph(k): i = nd('ShaderNodeTexImage', projection='BOX', projection_blend=.1); i.image = bpy.data.images.load(f'{SRC}/tex/{tex}/{k}.jpg', check_existing=True); i.image.colorspace_settings.name = 'sRGB' if k == 'diff' else 'Non-Color'; L(mp.outputs[0], i.inputs[0]); return i.outputs[0]
    def noi(sc, det=4, st=(1, 1, 1)): a = nd('ShaderNodeMapping'); L(tc, a.inputs[0]); a.inputs['Scale'].default_value = st; a.inputs['Location'].default_value = (_n[0] * 1.7,) * 3; x = nd('ShaderNodeTexNoise'); L(a.outputs[0], x.inputs['Vector']); x.inputs['Scale'].default_value = sc; x.inputs['Detail'].default_value = det; return x.outputs[0]
    if img is not None:
        uv = nd('ShaderNodeUVMap', uv_map='face'); i = nd('ShaderNodeTexImage', interpolation='Linear', extension='EXTEND'); i.image = pil(img); L(uv.outputs[0], i.inputs[0]); c = i.outputs[0]; ro = 0.45
    else:
        d = ph('diff'); c = d; bw = nd('ShaderNodeRGBToBW'); L(d, bw.inputs[0])
        if base is not None:
            k = ma('POWER', ma('DIVIDE', bw.outputs[0], avg(tex)), con); k = ma('MINIMUM', k, 2.2); v = nd('ShaderNodeVectorMath', operation='SCALE'); v.inputs[0].default_value = lin(base); put(v.inputs['Scale'], k); c = v.outputs[0]
            if own: c = mix(c, d, own)
        ro = mr(ph('rough'), 0.0, 1.0, *rough) if os.path.exists(f'{SRC}/tex/{tex}/rough.jpg') else sum(rough) / 2
    me = metal; geo = nd('ShaderNodeNewGeometry')
    if streak: c = mix(c, (*lin(0x2a2119), 1), ma('MULTIPLY', mr(noi(16, 4, (1, 1, .07)), .52, .72), streak))
    if chip is not None:
        bv = nd('ShaderNodeBevel', samples=6); bv.inputs['Radius'].default_value = cw; dt = nd('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L(bv.outputs[0], dt.inputs[0]); L(geo.outputs['Normal'], dt.inputs[1])
        e = ma('MULTIPLY', ma('MULTIPLY', mr(dt.outputs['Value'], .82, .985, 1.0, 0.0), mr(geo.outputs['Pointiness'], .48, .505)), mr(noi(24, 5), .60 - chips * .35, .68 - chips * .35)); e = ma('MAXIMUM', e, mr(noi(13, 6), .735 - chips * .05, .75 - chips * .05)); c = mix(c, (*lin(chip), 1), e); ro = ma('ADD', ma('MULTIPLY', e, -.15), ro); me = ma('MAXIMUM', ma('MULTIPLY', e, .7), metal)
    if grime:
        a = nd('ShaderNodeAmbientOcclusion', samples=12); a.inputs['Distance'].default_value = ao; g = ma('MULTIPLY', mr(a.outputs['AO'], .15, .95, 1.0, 0.0), mr(noi(7, 5), .25, .7, .55, 1.0)); c = mix(c, (*lin(0x14100c), 1), ma('MULTIPLY', g, grime, cl=True)); c = mix(c, (*lin(0x2e251a), 1), ma('MULTIPLY', mr(noi(3.2, 6), .52, .78), grime * .35))
    if em is not None: uv = nd('ShaderNodeUVMap', uv_map='face'); i = nd('ShaderNodeTexImage', extension='EXTEND'); i.image = pil(em, True); L(uv.outputs[0], i.inputs[0]); gl = i.outputs[0]
    else: gl = 1.0 if glow else 0.0
    if glow: c = nd('ShaderNodeRGB').outputs[0]; c.default_value = (*lin(glow), 1)
    E = nd('ShaderNodeEmission'); O = nd('ShaderNodeOutputMaterial'); L(E.outputs[0], O.inputs[0]); VIEW[m.name] = dict(nt=nt, E=E, c=c, r=ro, m=me, g=gl); return m
VIEW = {}
def pil(im, raw=False):
    im = im.convert('RGBA'); a = np.asarray(im, np.float32)[::-1] / 255; b = bpy.data.images.new('face', im.width, im.height, alpha=False); b.colorspace_settings.name = 'Non-Color' if raw else 'sRGB'; b.pixels.foreach_set(a.ravel()); b.pack(); return b

# ------------------------------------------------------------------ bodies
class Thing:
    def __init__(s, name): s.name = name; s.o = []; s.anchors = []; reset(); VIEW.clear()
    def put(s, me, m, at=(0, 0, 0), rot=(0, 0, 0)):
        o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o)
        if m is not None: me.materials.clear(); me.materials.append(m)
        me.transform(tm(at, rot)); s.o.append(o); return o
    def box(s, size, m, at=(0, 0, 0), rot=(0, 0, 0), b=.008, taper=None):
        """at: the middle of its underside"""
        me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=size, verts=bm.verts); bmesh.ops.translate(bm, vec=(0, 0, size[2] / 2), verts=bm.verts)
        if taper:
            for v in bm.verts:
                if v.co.z > size[2] * .5: v.co.x *= taper[0]; v.co.y *= taper[1]
        b = min(b, min(size) * .35)
        if b > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=1, affect='EDGES', clamp_overlap=True)
        bm.to_mesh(me); bm.free(); return s.put(me, m, at, rot)
    def lathe(s, pr, m, at=(0, 0, 0), rot=(0, 0, 0), n=16, arc=2 * PI):
        """pr: (radius, height) from the bottom, round the z axis"""
        full = arc > 6.28; k = n if full else n + 1; P, F = [], []
        for r, z in pr: P += [(r * math.cos(a), r * math.sin(a), z) for a in np.linspace(0, arc, k, endpoint=not full)]
        for i in range(len(pr) - 1): F += [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for j in range(n)]
        me = bpy.data.meshes.new('l'); me.from_pydata(P, [], F); clean(me, full); return s.put(me, m, at, rot)
    def rod(s, r, h, m, at=(0, 0, 0), rot=(0, 0, 0), n=12, b=.004, r2=None): r2 = r if r2 is None else r2; b = min(b, r * .3, h * .3); return s.lathe([(0, 0), (r - b, 0), (r, b), (r2, h - b), (r2 - b, h), (0, h)], m, at, rot, n)
    def tube(s, pts, r, m, sides=8, res=6, cyc=False, smooth=True):
        c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = max(0, sides // 4 - 1); c.resolution_u = res if smooth else 1; sp = c.splines.new('BEZIER' if smooth else 'POLY'); P = sp.bezier_points if smooth else sp.points; P.add(len(pts) - 1); sp.use_cyclic_u = cyc
        for q, p in zip(P, pts):
            if smooth: q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
            else: q.co = (*p, 1)
        c.use_fill_caps = True; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return s.put(me, m)
    def ext(s, pts, d, m, at=(0, 0, 0), rot=(0, 0, 0), b=.006):
        """a side outline (y, z) pushed out along x, d wide, centred"""
        n = len(pts); me = bpy.data.meshes.new('e'); me.from_pydata([(-d / 2, *p) for p in pts] + [(d / 2, *p) for p in pts], [], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if b: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .4], offset=b, segments=1, affect='EDGES', clamp_overlap=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(me); bm.free(); return s.put(me, m, at, rot)
    def plate(s, w, h, m, at=(0, 0, 0), rot=(0, 0, 0)):
        """a flat face looking towards -y, its middle at `at`, with its picture square on it"""
        me = bpy.data.meshes.new('f'); me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='face'); [setattr(u.data[i], 'uv', q) for i, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; return s.put(me, m, at, rot)
    def bolts(s, ps, r, m, rot=(0, 0, 0)):
        for p in ps: s.lathe([(0, 0), (r, 0), (r, r * .7), (r * .75, r), (0, r)], m, p, rot, 6)
    def anchor(s, kind, w, h, at, rot=(0, 0, 0), **k): M = tm(at, rot); s.anchors.append(dict(kind=kind, w=w, h=h, m=[round(float(v), 5) for r in M for v in r], **k))
    def finish(s, size=256, k=64, ss=2, angle=42, density=None, contrast=1.0, maxedge=0.45):
        sc = bpy.context.scene; bpy.ops.object.select_all(action='DESELECT')
        for o in s.o: o.select_set(True)
        bpy.context.view_layer.objects.active = s.o[0]; bpy.ops.object.join() if len(s.o) > 1 else None; o = bpy.context.view_layer.objects.active; split(o, maxedge); l = o.data.uv_layers.new(name='bake'); o.data.uv_layers.active = l; l.active_render = False
        bpy.ops.object.shade_smooth_by_angle(angle=rad(angle)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=rad(60), island_margin=.004, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=1.6 / size, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
        P = {w: bake(o, w, size * ss, 4 if w == 'c' else 1) for w in ('c', 'r', 'm', 'g')}; save(o, s.name, P, size, ss, k, s.anchors, contrast)
def tm(at=(0, 0, 0), rot=(0, 0, 0)): return Matrix.Translation(at) @ Matrix.Rotation(rad(rot[2]), 4, 'Z') @ Matrix.Rotation(rad(rot[1]), 4, 'Y') @ Matrix.Rotation(rad(rot[0]), 4, 'X')
def clean(me, full=True):
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
def split(o, L):
    """long edges are cut, so the light baked on the corners has somewhere to lie"""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces)
    for _ in range(4):
        es = [e for e in bm.edges if e.calc_length() > L and max((f.calc_area() for f in e.link_faces), default=0) > .008]
        if not es: break
        bmesh.ops.subdivide_edges(bm, edges=es, cuts=1); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bm.to_mesh(o.data); bm.free()
def bake(o, what, S, samples):
    sc = bpy.context.scene; sc.cycles.samples = samples; im = bpy.data.images.new(what, S, S, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'
    for m in o.data.materials:
        v = VIEW[m.name]; nt = v['nt']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t; s = v['E'].inputs['Color']
        for l in list(s.links): nt.links.remove(l)
        q = v[what]
        if hasattr(q, 'links'): nt.links.new(q, s)
        else: s.default_value = (q, q, q, 1) if np.isscalar(q) else (*q[:3], 1)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='EMIT', margin=0, use_clear=True); a = np.array(im.pixels[:], np.float32).reshape(S, S, 4)[::-1]; bpy.data.images.remove(im); return a
def down(a, ss): S = a.shape[0] // ss; q = a.reshape(S, ss, S, ss, 4); w = q[..., 3:]; return (q[..., :3] * w).sum((1, 3)) / np.maximum(1e-6, w.sum((1, 3))), w.mean((1, 3))[..., 0] > .02
def fill(a, on):
    a, on = a.copy(), on.copy()
    for _ in range(24):
        if on.all(): break
        s = np.zeros_like(a); n = np.zeros(on.shape, np.float32)
        for d in ((0, 1), (1, 0), (0, -1), (-1, 0)): m = np.roll(on, d, (0, 1)); s += np.roll(a, d, (0, 1)) * m[..., None]; n += m
        g = ~on & (n > 0); a[g] = s[g] / n[g][:, None]; on |= g
    return a
def tosrgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
def save(o, name, P, size, ss, k, anchors, contrast=1.0):
    c, on = down(P['c'], ss); c = fill(c, on); s = tosrgb(c); m = s[on].mean() if on.any() else .4; s = np.clip((s - m) * contrast + m, 0, 1)
    im = Image.fromarray((s * 255).astype(np.uint8)).quantize(k, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE)
    q = np.dstack([fill(down(P[w], ss)[0], on)[..., 0] for w in ('g', 'r', 'm')]); q = (np.clip(q, 0, 1) * 15).round() / 15 * 255; mr = Image.fromarray(q.astype(np.uint8)); mr = mr if q[..., 0].max() > 0 else mr.resize((size // 2, size // 2), Image.NEAREST)
    b = lambda i: (lambda f: (i.save(f, 'PNG', optimize=True), f.getvalue())[1])(io.BytesIO()); v, nn, u, I = mesh(o); lo, hi = v.min(0), v.max(0)
    np.savez(f'{WORK}/{name}.npz', v=v, n=nn, u=u, i=I, tex=np.frombuffer(b(im), np.uint8), mr=np.frombuffer(b(mr), np.uint8), anchors=json.dumps(anchors)); print('THING', name, len(I) // 3, 'tris', len(v), 'verts', size, 'px', [round(float(q), 2) for q in hi - lo], flush=True)
def mesh(o):
    """the game's corners: position, normal, picture; y up, front towards +z"""
    me = o.data; me.calc_loop_triangles(); uv = me.uv_layers['bake' if 'bake' in me.uv_layers else 0].data; cn = me.corner_normals; T = np.array([list(t.loops) for t in me.loop_triangles]).reshape(-1); vi = np.array([me.loops[int(i)].vertex_index for i in T]); co = np.array([v.co for v in me.vertices], np.float32); P = co[vi]; N = np.array([cn[int(i)].vector for i in T], np.float32); U = np.array([uv[int(i)].uv for i in T], np.float32); U[:, 1] = 1 - U[:, 1]
    P, N = P[:, [0, 2, 1]] * [1, 1, -1], N[:, [0, 2, 1]] * [1, 1, -1]; key = np.round(np.concatenate([P * 4000, N * 60, U * 4000], 1)).astype(np.int32); _, f, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); I = inv.reshape(-1, 3); I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; return P[f].astype(np.float32), N[f].astype(np.float32), U[f], I.reshape(-1).astype(np.uint32)

# ------------------------------------------------------------------ a found model, made light
def found(name, src, turn=0, only='', tris=1500, size=256, cut='', k=64, bright=1.0):
    sc = reset(); VIEW.clear(); bpy.ops.import_scene.gltf(filepath=f'{SRC}/src/{src}/{src}.gltf'); ms = [o for o in bpy.data.objects if o.type == 'MESH']; ms = ([o for o in ms if re.search(only, o.name)] or ms) if only else ms
    for o in ms:
        o.data = o.data.copy(); w = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix(); o.data.transform(w)
        if w.determinant() < 0: o.data.flip_normals()
    for o in list(bpy.data.objects):
        if o not in ms: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ms]; bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join() if len(ms) > 1 else None; h = bpy.context.view_layer.objects.active; h.modifiers.clear()
    if cut: b = bmesh.new(); b.from_mesh(h.data); no = {i for i, m in enumerate(h.data.materials) if m and re.search(cut, m.name, re.I)}; bmesh.ops.delete(b, geom=[f for f in b.faces if f.material_index in no], context='FACES'); b.to_mesh(h.data); b.free()
    h.data.transform(Matrix.Rotation(rad(turn), 4, 'Z')); P = np.array([v.co for v in h.data.vertices]); lo, hi = P.min(0), P.max(0); h.data.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))); ext = float((hi - lo).max())
    l = h.copy(); l.data = h.data.copy(); bpy.context.collection.objects.link(l); bpy.ops.object.select_all(action='DESELECT'); l.select_set(True); bpy.context.view_layer.objects.active = l
    if l.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=ext * 4e-4); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); n = len(l.data.polygons)
    if n > tris: m = l.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; bpy.ops.object.modifier_apply(modifier='d')
    split(l, .45); l.data.materials.clear(); m = bpy.data.materials.new('low'); m.use_nodes = True; l.data.materials.append(m)
    for p in l.data.polygons: p.material_index = 0
    bpy.ops.object.shade_smooth_by_angle(angle=rad(42))
    while len(l.data.uv_layers): l.data.uv_layers.remove(l.data.uv_layers[0])
    l.data.uv_layers.new(name='bake'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=rad(62), island_margin=.004); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=1.6 / size, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    V = []
    for m2 in h.data.materials:
        if m2 is None or not m2.use_nodes: continue
        nt = m2.node_tree; b = next((q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'), None); out = next(q for q in nt.nodes if q.type == 'OUTPUT_MATERIAL'); E = nt.nodes.new('ShaderNodeEmission')
        def sock(nm, d):
            s = b.inputs[nm] if b else None
            if s is not None and s.is_linked: return s.links[0].from_socket
            v = s.default_value if s is not None else d; return v if np.isscalar(v) else tuple(v)
        a = nt.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 12; a.inputs['Distance'].default_value = .1; g = nt.nodes.new('ShaderNodeNewGeometry'); d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; nt.links.new(g.outputs['Normal'], d.inputs[1]); nr = b.inputs['Normal'] if b else None; nt.links.new(nr.links[0].from_socket if nr is not None and nr.is_linked else g.outputs['Normal'], d.inputs[0])
        V.append((nt, E, out, dict(c=sock('Base Color', .5), r=sock('Roughness', .6), m=sock('Metallic', 0.0), a=a.outputs['AO'], v=d.outputs['Value'])))
    def bk(what, samples=1, ss=2):
        S = size * ss; sc.cycles.samples = samples; im = bpy.data.images.new(what, S, S, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; nt = l.data.materials[0].node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t
        for q, E, out, v in V:
            s = E.inputs['Color']; [q.links.remove(x) for x in list(s.links)]; x = v[what]
            if hasattr(x, 'links'): q.links.new(x, s)
            else: s.default_value = (x, x, x, 1) if np.isscalar(x) else (*x[:3], 1)
            q.links.new(E.outputs[0], out.inputs['Surface'])
        bpy.ops.object.select_all(action='DESELECT'); h.select_set(True); l.select_set(True); bpy.context.view_layer.objects.active = l; bpy.ops.object.bake(type='EMIT', cage_extrusion=ext * .03, max_ray_distance=ext * .14, use_selected_to_active=True, margin=0); a = np.array(im.pixels[:], np.float32).reshape(S, S, 4)[::-1]; bpy.data.images.remove(im); nt.nodes.remove(t); return a
    c, ao, v = bk('c'), bk('a', 6), bk('v'); mm = bk('m'); g = np.clip(v[..., :1], 0, 1); c = np.concatenate([c[..., :3] * bright * (.35 + .65 * np.clip(ao[..., :1], 0, 1) ** 1.2) * (.45 + .58 * g ** 4) * (1 + .35 * (mm[..., :1] > .5)), c[..., 3:] * (ao[..., :1] > .003)], -1)
    z = np.zeros_like(c); save(l, name, dict(c=c, r=bk('r'), m=mm, g=z), size, 2, k, [])
