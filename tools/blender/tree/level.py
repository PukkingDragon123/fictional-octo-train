"""
THE LEVELS BEHIND THE SKILL TREE (round 49, src/ui/menus/archive/level.ts): for each branch one stretch of a Backrooms level,
as long as it is before it comes round again, that the camera drifts through for ever. Built here at its true size with CC0
surfaces and things (Poly Haven), lit by its own lamps in Cycles with the stretches before and after it standing, so the light
runs on without a seam. What goes out is one file: the shapes, their small surfaces laid at their true scale, and one map of
the light that falls on everything, so in the game it costs a picture and no lamps.
  python level.py <name> <out.glb> --ph <dir with src/ and tex/> [--quick]
Metres; x right, y ahead, z up.
"""
import bpy, bmesh, json, math, os, struct, sys, io
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw
A = sys.argv; NAME, OUT = A[1], A[2]; PH = A[A.index('--ph') + 1]; QUICK = '--quick' in A
S = lambda h: tuple(((h >> k) & 255) / 255 for k in (16, 8, 0)); LIN = lambda h: tuple(c ** 2.2 for c in S(h))

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
objs, mats, lamps, glow = [], {}, [], []

# ---------------------------------------------------------------- surfaces
def img(a): im = bpy.data.images.new('i', a.shape[1], a.shape[0], alpha=True); f = np.ones((*a.shape[:2], 4), np.float32); f[..., :a.shape[2]] = a[::-1] / 255.0; im.pixels.foreach_set(f.ravel()); im.pack(); return im
def material(name, pic, tint=(1, 1, 1), emit=0.0, cut=False):
    """pic: an array; what the game multiplies the light by. Its mean is what bounces in the bake"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(pic); uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'u'; nt.links.new(uv.outputs[0], t.inputs[0]); mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; nt.links.new(t.outputs[0], mu.inputs[6]); mu.inputs[7].default_value = (*tint, 1); nt.links.new(mu.outputs[2], b.inputs['Base Color'])
    if cut: nt.links.new(t.outputs[1], b.inputs['Alpha'])
    if emit: b.inputs['Emission Strength'].default_value = 0  # (what glows is lit by its lamp; it is drawn bright in the game)
    mats[name] = dict(m=m, pic=pic, tint=tint, emit=emit, cut=cut); return m
def surface(name, tex, size=512, tint=(1, 1, 1), sat=1.0, gain=1.0, colours=56, relief=0.9):
    """a photographed surface with the shade of its own relief in it, brought down to a few colours"""
    d = f'{PH}/tex/{tex}/'; g = lambda n: np.asarray(Image.open(d + n + '.jpg').convert('RGB').resize((size, size), Image.LANCZOS), np.float32) / 255
    c = g('col'); ao = g('ao')[..., :1] if os.path.exists(d + 'ao.jpg') else 1.0; n = g('nor') if os.path.exists(d + 'nor.jpg') else None
    c = c * (1 - 0.55 * (1 - ao)); c = c * (1 + relief * (n[..., 1:2] * 2 - 1) + relief * 0.4 * (n[..., 0:1] * -2 + 1)) if n is not None else c
    l = c.mean(-1, keepdims=True); c = np.clip((l + (c - l) * sat) * gain, 0, 1); im = Image.fromarray((c * 255).astype(np.uint8)).quantize(colours, method=Image.Quantize.MEDIANCUT, kmeans=1, dither=Image.Dither.FLOYDSTEINBERG).convert('RGB'); return material(name, np.asarray(im), tint)
def flat(name, h, emit=0.0): return material(name, np.full((4, 4, 3), [int(c * 255) for c in S(h)], np.uint8), emit=emit)

# ---------------------------------------------------------------- shapes
def add(bm, mat, tile=2.5, name='o', smooth=False, uv='box'):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(mats[mat]['m']); l = me.uv_layers.new(name='u'); me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons))
    if uv == 'box':
        for p in me.polygons:
            n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
            for li in p.loop_indices: v = me.vertices[me.loops[li].vertex_index].co; l.data[li].uv = ((v.y, v.z) if ax == 0 else (v.x, v.z) if ax == 1 else (v.x, v.y)); l.data[li].uv = (l.data[li].uv[0] / tile, l.data[li].uv[1] / tile)
    objs.append(o); return o
def cube(c, s, mat, tile=2.5, bev=0.0, cut=None, skip=()):
    """a block; cut: how finely each side is parted (light needs no parting: it has its map)"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts); bmesh.ops.translate(bm, vec=c, verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=1, affect='EDGES')
    bm.normal_update(); kill = [f for f in bm.faces if any((f.normal - Vector(d)).length < 0.1 for d in skip)]
    if kill: bmesh.ops.delete(bm, geom=kill, context='FACES')
    return add(bm, mat, tile)
def plane(x0, x1, y0, y1, z, mat, tile=2.5, up=True):
    bm = bmesh.new(); v = [bm.verts.new(q) for q in ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))]; bm.faces.new(v if up else v[::-1]); return add(bm, mat, tile)
def pipe(a, b, r, mat, n=10, tile=1.2):
    a, b = Vector(a), Vector(b); bm = bmesh.new(); L = (b - a).length; bmesh.ops.create_cone(bm, segments=n, radius1=r, radius2=r, depth=L, cap_ends=False); bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(), verts=bm.verts); return add(bm, mat, tile, smooth=True)
def decal(c, w, h, mat, cell, n=4, rot=0.0, wall=None):
    """a painted mark on the floor (or on a wall that faces x = wall) out of a sheet of n x n"""
    bm = bmesh.new(); q = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]; R = Matrix.Rotation(rot, 3, 'Z'); vs = []
    for x, y in q: p = R @ Vector((x, y, 0)) if wall is None else Vector((0, -x * wall, y)); vs.append(bm.verts.new(p + Vector(c)))
    bm.faces.new(vs); o = add(bm, mat, uv='no'); i, j = cell
    for li, (u, v) in zip(o.data.polygons[0].loop_indices, ((0, 0), (1, 0), (1, 1), (0, 1))): o.data.uv_layers['u'].data[li].uv = ((i + u) / n, 1 - (j + 1 - v) / n)
    return o
def thing(src, at, yaw=0.0, k=1.0, tris=2500, only=None, tex=512, gain=1.0, sat=1.0, tilt=(0, 0), tint=(1, 1, 1)):
    """a finished CC0 thing, thinned, standing on z = at[2]"""
    before = set(bpy.data.objects); d = f'{PH}/src/{src}'; f = next(q for q in os.listdir(d) if q.endswith(('.gltf', '.glb'))); bpy.ops.import_scene.gltf(filepath=f'{d}/{f}'); new = [o for o in bpy.data.objects if o not in before]; ms = [o for o in new if o.type == 'MESH' and (not only or only in o.name)]
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: w = o.matrix_world.copy(); o.data = o.data.copy(); o.parent = None; o.matrix_world = Matrix(); o.data.transform(w); o.select_set(True)
    for o in new:
        if o not in ms: bpy.data.objects.remove(o)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; me = o.data; n = len(me.polygons)
    if me.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    if n > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; bpy.ops.object.modifier_apply(modifier='d')
    P = np.array([v.co for v in me.vertices]); lo, hi = P.min(0), P.max(0); me.transform(Matrix.Translation(-Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2])))); me.transform(Matrix.Translation(at) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Rotation(math.radians(tilt[0]), 4, 'X') @ Matrix.Rotation(math.radians(tilt[1]), 4, 'Y') @ Matrix.Scale(k, 4))
    me.uv_layers[0].name = 'u'
    while len(me.uv_layers) > 1: me.uv_layers.remove(me.uv_layers[-1])
    for i, m in enumerate(me.materials):
        key = f'{src}:{m.name}:{tint}'
        if key not in mats:
            b = next((q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'), None); s = b.inputs['Base Color'] if b else None; im = None; todo = [s.links[0].from_node] if s is not None and s.is_linked else []
            while todo and im is None:
                q = todo.pop()
                if q.type == 'TEX_IMAGE': im = q.image
                else: todo += [l.from_node for i_ in q.inputs for l in i_.links]
            if im is not None: w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3]; pic = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((tex, tex), Image.LANCZOS), np.float32) / 255; l = pic.mean(-1, keepdims=True); pic = (np.clip((l + (pic - l) * sat) * gain, 0, 1) * 255).astype(np.uint8); pic = np.asarray(Image.fromarray(pic).quantize(64, method=Image.Quantize.MEDIANCUT, kmeans=1).convert('RGB'))
            else: pic = np.full((4, 4, 3), [int(np.clip(c, 0, 1) ** (1 / 2.2) * 255) for c in (s.default_value[:3] if s is not None else (.5, .5, .5))], np.uint8)
            material(key, pic, tint)
        me.materials[i] = mats[key]['m']
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(45)); objs.append(o); return o
def lamp(at, col, watts, size=(0.2, 1.2), down=True, rot=None, kind='AREA', r=0.05):
    l = bpy.data.lights.new('l', kind); l.energy = watts; l.color = LIN(col); o = bpy.data.objects.new('l', l); o.location = at
    if kind == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.spread = math.radians(165)
    else: l.shadow_soft_size = r
    if rot: o.rotation_euler = rot
    bpy.context.collection.objects.link(o); lamps.append(o); return o

# ---------------------------------------------------------------- the light
def activate(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def bake_light(L, MOD, size, spp):
    me = L.data; me.uv_layers.new(name='lm'); me.uv_layers.active = me.uv_layers['lm']; activate(L); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=2.2 / size, rotate=True, margin_method='FRACTION'); bpy.ops.object.mode_set(mode='OBJECT')
    # the stretches before and after it, with their lamps
    for s in (-1, 1):
        q = bpy.data.objects.new('n', me); q.location.y = s * MOD; bpy.context.collection.objects.link(q)
        for l in lamps: w = l.copy(); w.location.y += s * MOD; bpy.context.collection.objects.link(w)
    im = bpy.data.images.new('lm', size, size, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    for m in me.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
    get = lambda: (lambda a: (im.pixels.foreach_get(a), a.reshape(size, size, 4).copy())[1])(np.empty(size * size * 4, np.float32)); activate(L); sc.render.bake.margin = 0; sc.render.bake.use_clear = True; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 5; sc.cycles.samples = spp; sc.cycles.use_adaptive_sampling = False; sc.cycles.sample_clamp_indirect = 6
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); lit = get(); sc.cycles.samples = 1; bpy.ops.object.bake(type='NORMAL', normal_space='OBJECT'); nor = get()
    ems = []
    for m in me.materials:
        nt = m.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); g = nt.nodes.new('ShaderNodeNewGeometry'); e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(g.outputs['Position'], e.inputs['Color']); nt.links.new(e.outputs[0], out.inputs['Surface'])
    bpy.ops.object.bake(type='EMIT'); pos = get(); on = lit[..., 3] > 0.5; N = nor[..., :3] * 2 - 1; X = pos[..., :3]; c = lit[..., :3] * math.pi * 1.0
    # (a grainless light: each texel takes the mean of those near it that lie on the same surface)
    var = c.copy()
    for step in (1, 2, 4, 3, 1):
        acc = np.zeros_like(c); W = np.zeros(on.shape, np.float32)
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                r = lambda a: np.roll(a, (dy * step, dx * step), (0, 1)); w = np.exp(-(dx * dx + dy * dy) / 4.0) * r(on) * np.clip((r(N) * N).sum(-1), 0, 1) ** 24 * np.exp(-((r(X) - X) ** 2).sum(-1) / (2 * (0.12 * step) ** 2))
                dl = (np.log(r(c).mean(-1) + 0.02) - np.log(c.mean(-1) + 0.02)) ** 2; w = w * np.exp(-dl / (0.5 if step > 1 else 1.2)); acc += r(c) * w[..., None]; W += w
        c = np.where(on[..., None], acc / np.maximum(W, 1e-6)[..., None], 0)
    f = on.copy()
    for _ in range(6):
        s_ = np.zeros_like(c); n = np.zeros(f.shape, np.float32)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)): k = np.roll(f, (dy, dx), (0, 1)); s_ += np.roll(c, (dy, dx), (0, 1)) * k[..., None]; n += k
        g = ~f & (n > 0); c[g] = s_[g] / n[g][:, None]; f |= g
    return c

# ---------------------------------------------------------------- the file
def pack(L, light, MOD, extra):
    me = L.data; me.calc_loop_triangles(); T = np.array([t.loops[:] for t in me.loop_triangles]); mi = np.array([t.material_index for t in me.loop_triangles]); vi = np.array([l.vertex_index for l in me.loops]); co = np.array([v.co for v in me.vertices], np.float32); u = np.array([q.uv for q in me.uv_layers['u'].data], np.float32); v = np.array([q.uv for q in me.uv_layers['lm'].data], np.float32); cn = np.array([q.vector for q in me.corner_normals], np.float32)
    B, views, prims, pics = b'', [], [], []
    def put(b):
        nonlocal B; views.append(dict(buffer=0, byteOffset=len(B), byteLength=len(b))); B += b + b'\0' * (-len(b) % 4); return len(views) - 1
    def jpg(a, q=88): b = io.BytesIO(); Image.fromarray(a).save(b, 'JPEG', quality=q, subsampling=0); return b.getvalue()
    def png(a): b = io.BytesIO(); Image.fromarray(a).save(b, 'PNG', optimize=True); return b.getvalue()
    names = {q['m'].name: q for q in mats.values()}
    for i, m in enumerate(me.materials):
        t = T[mi == i]
        if not len(t): continue
        q = names[m.name]; l = t.reshape(-1); P = co[vi[l]][:, [0, 2, 1]] * [1, 1, -1]; N = cn[l][:, [0, 2, 1]] * [1, 1, -1]; U = u[l].copy(); V = v[l]
        key = np.concatenate([np.round(P * 2000), np.round(N * 40), np.round(U * 2000), np.round(V * 16000)], 1).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); P, N, U, V = P[first], N[first], U[first], V[first]
        n8 = np.zeros((len(N), 4), np.int8); n8[:, :3] = np.clip(np.round(N * 127), -127, 127); U[:, 1] = 1 - U[:, 1]; V = np.stack([V[:, 0], 1 - V[:, 1]], 1); I = inv.astype('<u2' if len(P) < 65536 else '<u4')
        pics.append(put(png(q['pic']) if q['cut'] or q['pic'].shape[0] < 16 else jpg(q['pic']))); prims.append(dict(p=put(P.astype('<f4').tobytes()), n=put(n8.tobytes()), u=put(U.astype('<f4').tobytes()), l=put(np.clip(np.round(V * 65535), 0, 65535).astype('<u2').tobytes()), i=put(I.tobytes()), wide=len(P) >= 65536, pic=pics[-1], tint=[float(x) for x in q['tint']], emit=float(q['emit']), cut=bool(q['cut']), name=m.name, tris=len(t)))
    top = float(np.quantile(light[light.sum(-1) > 0], 0.9985)); e = np.clip(light / top, 0, 1) ** (1 / 2.2); lm = put(jpg((e[::-1] * 255 + 0.5).astype(np.uint8), 90)); j = dict(asset=dict(version='2.0', generator='limbo tree/level.py'), buffers=[dict(byteLength=len(B))], bufferViews=views, extras=dict(level=NAME, mod=MOD, prims=prims, light=lm, top=top, **extra)); js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(B)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(B), 0x004E4942) + B); print('LEVEL', NAME, len(T), 'tris', os.path.getsize(OUT) // 1024, 'KB', 'light top', round(top, 2), 'mean', light[light.sum(-1) > 0].mean(0).round(3).tolist())

# ================================================================ THE SODIUM LEVEL: a car park that goes on (Combat)
def worn(draw, size, seed, keep=0.62):
    """paint on concrete: what is left of it"""
    r = np.random.default_rng(seed); a = np.asarray(draw, np.float32); n = sum(np.asarray(Image.fromarray((r.random((s, s)) * 255).astype(np.uint8)).resize((size, size), Image.BICUBIC), np.float32) / 255 * w for s, w in ((24, 0.3), (64, 0.35), (256, 0.35))); a[..., 3] *= (n < np.quantile(n, keep + 0.24)); a[..., :3] *= (0.78 + 0.3 * n)[..., None]; return np.clip(a, 0, 255).astype(np.uint8)
def parking():
    MOD, H = 24.0, 2.95; global objs
    surface('wall', 'concrete_wall_008', tint=(0.92, 0.95, 1.0), gain=1.25); surface('slab', 'concrete_wall_004', tint=(0.9, 0.93, 1.0), gain=1.15); surface('floor', 'garage_floor', size=768, sat=0.35, gain=0.95, tint=(0.82, 0.86, 0.92)); surface('block', 'concrete_block_wall', gain=1.6, sat=0.8); surface('pipe', 'painted_metal_shutter', size=256, gain=1.0); surface('rust', 'rusty_metal_04', size=256, gain=1.0)
    surface('green', 'painted_concrete', gain=1.15, sat=0.8); flat('lampw', 0xffd9a0, 6.0); flat('lampc', 0xc8f0ff, 5.0); flat('dead', 0x5a5a54); flat('red', 0x8a2418); flat('grey', 0x6c7274); flat('dark', 0x202224); flat('exit', 0x58ff9a, 3.0); flat('tv', 0xa8d0ff, 2.6)
    # the floor, the slab over it, its beams, the walls
    plane(-8.9, 21.0, 0, MOD, 0, 'floor', 3.2); plane(-8.9, 21.0, 0, MOD, H, 'slab', 3.0, up=False)
    cube((-9.05, MOD / 2, 1.5), (0.3, MOD, 3.0), 'wall', 3.0, skip=[(0, 1, 0), (0, -1, 0)]); cube((21.1, MOD / 2, 1.5), (0.3, MOD, 3.0), 'block', 2.4, skip=[(0, 1, 0), (0, -1, 0)])
    cube((-8.86, MOD / 2, 0.55), (0.06, MOD, 1.1), 'green', 2.6, skip=[(0, 1, 0), (0, -1, 0)])
    for y in (4, 12, 20):
        cube((6.05, y, H - 0.24), (29.9, 0.42, 0.48), 'wall', 3.0, 0.02)
        for x in (-3.75, 3.75, 9.0, 16.0):
            cube((x, y, (H - 0.45) / 2), (0.62, 0.62, H - 0.45), 'wall', 2.6, 0.035); cube((x, y, 0.5), (0.66, 0.66, 1.0), 'green' if x in (-3.75, 9.0) else 'wall', 2.2, 0.035); cube((x, y, 0.09), (0.82, 0.82, 0.18), 'slab', 2.0, 0.03)
    for x in (-3.75, 3.75, 9.0, 16.0): cube((x, MOD / 2, H - 0.14), (0.4, MOD, 0.28), 'wall', 3.0, skip=[(0, 1, 0), (0, -1, 0)])
    # what runs under the slab: a duct, sprinkler pipes, conduits, a tray of cables
    for i in range(12): cube((-6.3, i * 2 + 1, H - 0.62), (0.9, 1.94, 0.42), 'pipe', 1.4, 0.015); cube((-6.3, i * 2, H - 0.62), (0.97, 0.06, 0.49), 'grey', 1)
    for x, r, m in ((-2.35, 0.075, 'red'), (-2.1, 0.045, 'grey'), (-1.9, 0.03, 'grey'), (2.2, 0.095, 'rust'), (6.4, 0.06, 'red'), (11.8, 0.09, 'pipe'), (12.1, 0.05, 'grey')):
        pipe((x, 0, H - 0.6 - r), (x, MOD, H - 0.6 - r), r, m)
        for y in (2, 6, 10, 14, 18, 22): cube((x, y, H - 0.6 - r), (r * 2 + 0.05, 0.09, r * 2 + 0.05), 'dark', 1); cube((x, y, H - 0.3), (0.02, 0.02, 0.62), 'dark', 1)
    for y in (3, 9, 15, 21): pipe((-2.35, y, H - 0.68), (-0.9, y, H - 0.68), 0.03, 'red', 6); pipe((-0.9, y, H - 0.68), (-0.9, y, H - 0.84), 0.022, 'grey', 6); cube((-0.9, y, H - 0.86), (0.09, 0.09, 0.02), 'grey', 1)
    for s in (-0.16, 0.16): cube((2.75 + s, MOD / 2, H - 0.62), (0.02, MOD, 0.09), 'grey', 1, skip=[(0, 1, 0), (0, -1, 0)])
    for i in range(48): cube((2.75, i * 0.5 + 0.2, H - 0.65), (0.32, 0.04, 0.02), 'grey', 1)
    for x, r in ((2.65, 0.035), (2.74, 0.028), (2.82, 0.04)): pipe((x, 0, H - 0.6), (x, MOD, H - 0.6), r, 'dark', 7)
    # the lamps: sodium down the lane, cold tubes over the next, a bulkhead lamp on the wall
    for i, y in enumerate((0.0, 8.0, 16.0)):
        y = (y + 8) % MOD if i < 0 else y
        for q in ((y, y + MOD) if y == 0 else (y,)):
            if q < MOD + 0.1 and q > -0.1 and not (q == MOD): cube((0, q + 0.72, H - 0.5), (0.24, 1.36, 0.12), 'grey', 1, 0.02); cube((0, q + 0.72, H - 0.575), (0.17, 1.28, 0.05), 'lampw', 1); cube((0, q + 0.2, H - 0.24), (0.02, 0.02, 0.5), 'dark', 1); cube((0, q + 1.24, H - 0.24), (0.02, 0.02, 0.5), 'dark', 1); lamp((0, q + 0.72, H - 0.62), 0xffa552, 330, (0.18, 1.3))
        dead = i == 1; cube((12.6, y + 1.2, H - 0.5), (0.2, 1.3, 0.1), 'grey', 1, 0.02); cube((12.6, y + 1.2, H - 0.56), (0.1, 1.2, 0.04), 'dead' if dead else 'lampc', 1)
        if not dead: lamp((12.6, y + 1.2, H - 0.6), 0x9fe0ff, 150, (0.12, 1.2))
    for y in (8.0, 24.0 - 0.001): cube((-8.86, y % 23.9, 2.1), (0.14, 0.34, 0.2), 'grey', 1, 0.02); cube((-8.77, y % 23.9, 2.1), (0.08, 0.26, 0.13), 'lampw', 1); lamp((-8.6, y % 23.9, 2.1), 0xffb060, 46, kind='POINT', r=0.08)
    # paint: the bays, a line down the lane, arrows, the level's number on its columns
    sh = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); d = ImageDraw.Draw(sh); W, Y, R = (150, 148, 138, 255), (150, 108, 40, 255), (190, 52, 34, 255); d.rectangle((0, 0, 127, 127), fill=W); d.rectangle((128, 0, 255, 127), fill=Y); d.polygon([(320, 6), (372, 60), (338, 60), (338, 122), (302, 122), (302, 60), (268, 60)], fill=W)
    hz = Image.new('RGBA', (128, 128), (24, 23, 22, 255)); q = ImageDraw.Draw(hz)
    for i in range(-4, 6): q.polygon([(i * 32, 128), (16 + i * 32, 128), (80 + i * 32, 0), (64 + i * 32, 0)], fill=Y)
    sh.paste(hz, (384, 0)); from PIL import ImageFont; F = next((p for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') if os.path.exists(p)), None); fo = ImageFont.truetype(F, 88) if F else ImageFont.load_default(88)
    for i, s in enumerate(('1', 'B7', 'P1', '09')): d.text((i * 128 + 64, 192), s, font=fo, fill=W if i % 2 == 0 else Y, anchor='mm')
    material('mark', worn(sh, 512, 4), cut=True); z = 0.006
    for y in (0.6, 3.6 + 3.8, 12.6 - 2.2, 13.4, 16.4, 19.4, 22.4): decal((-6.1, y, z), 5.1, 0.12, 'mark', (0, 0)); decal((6.3, y, z), 5.0, 0.12, 'mark', (0, 0)); decal((18.6, y, z), 4.6, 0.12, 'mark', (0, 0))
    for y in range(0, 24, 4): decal((0, y + 1.2, z), 0.12, 1.9, 'mark', (1, 0))
    decal((-1.7, 9.0, z), 1.0, 2.6, 'mark', (2, 0)); decal((1.7, 19.0, z), 1.0, 2.6, 'mark', (2, 0), rot=math.pi)
    for x, y, c in ((-3.75, 4, 1), (-3.75, 12, 2), (-3.75, 20, 1), (3.75, 4, 3), (3.75, 12, 0), (3.75, 20, 3)):
        o = decal((x, y - 0.316, 1.72), 0.52, 0.52, 'mark', (c, 1), wall=1); me = o.data
        for v, (a, b) in zip(me.vertices, ((-1, -1), (1, -1), (1, 1), (-1, 1))): v.co = (x + a * 0.26, y - 0.318, 1.72 + b * 0.26)
    for y in (4, 12, 20):
        for x in (-3.75, 3.75):
            o = decal((x, y - 0.335, 1.05), 0.6, 0.2, 'mark', (3, 0), wall=1)
            for v, (a, b) in zip(o.data.vertices, ((-1, -1), (1, -1), (1, 1), (-1, 1))): v.co = (x + a * 0.31, y - 0.334, 0.9 + b * 0.09)
    # what was left here
    thing('covered_car', (-6.15, 5.5, 0), 90, tris=5200, tex=768, gain=0.72); thing('covered_car', (6.35, 17.9, 0), -88, tris=4200, tex=768, gain=0.72); thing('covered_car', (18.4, 9.0, 0), 90, tris=1800, tex=768, gain=0.72)
    thing('concrete_road_barrier_02', (-6.4, 14.9, 0), 6, tris=900, gain=1.2); thing('concrete_road_barrier_02', (-5.9, 16.6, 0), -14, tris=900, gain=1.2)
    for x, y, h, r, t in ((-7.9, 20.7, 0, 0, 0), (-7.85, 20.75, 0.2, 40, 0), (-7.95, 20.68, 0.4, 90, 0), (-7.2, 20.3, 0, 10, 0), (-7.0, 21.4, 0.0, 30, 0)): thing('old_tyre', (x, y, h), r, tris=700, tex=256)
    thing('ArmChair_01', (6.4, 9.2, 0), 152, tris=2600, gain=1.2, tint=(0.5, 0.38, 0.29)); thing('Television_01', (5.4, 7.7, 0.0), 60, tris=1500, gain=1.2) if os.path.isdir(f'{PH}/src/Television_01') else None
    lamp((6.0, 8.2, 1.0), 0x9cc8ff, 26, kind='POINT', r=0.2); lamp((6.4, 8.8, H - 0.9), 0xffc890, 70, kind='POINT', r=0.06); cube((6.4, 8.8, H - 0.5), (0.012, 0.012, 0.8), 'dark', 1); cube((6.4, 8.8, H - 0.86), (0.07, 0.07, 0.1), 'lampw', 1)
    thing('metal_trash_can', (-4.4, 11.3, 0), 20, tris=900); thing('trashbag', (-4.9, 11.8, 0), 60, tris=900); thing('trashbag', (-4.9, 12.7, 0), 160, tris=900); thing('cardboard_box_01', (4.6, 21.2, 0), 14, tris=500); thing('cardboard_box_01', (4.75, 21.25, 0.38), 50, k=0.8, tris=500); thing('industrial_storage_cart', (4.7, 13.4, 0), 78, tris=1500)
    thing('utility_box_01', (-8.8, 12.2, 1.1), 90, tris=900); thing('utility_box_02', (-8.8, 17.4, 1.0), 90, tris=900); thing('korean_fire_extinguisher_01', (3.75, 11.62, 0.95), 180, tris=900); thing('korean_fire_extinguisher_01', (-3.75, 19.62, 0.95), 180, tris=900); thing('WetFloorSign_01', (1.5, 14.6, 0), 24, tris=600)
    # a lit sign for a way out, far off to the side
    cube((9.0, 19.6, 2.18), (0.5, 0.06, 0.2), 'exit', 1); lamp((9.0, 19.4, 2.0), 0x50ff90, 20, kind='POINT', r=0.1)
    return MOD, dict(lamps=[[0, H - 0.6, -y - 0.72] for y in (0, 8, 16)], cold=[[12.6, H - 0.6, -y - 1.2] for y in (0, 16)], bulb=[6.4, H - 0.86, -8.8], fog=[0.052, 0.042, 0.038], height=H)

MOD, extra = {'parking': parking}[NAME](); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.05, 0.045, 0.05, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.6
activate(objs[0])
for o in objs: o.select_set(True)
bpy.ops.object.join(); L = bpy.context.view_layer.objects.active; print('joined', len(L.data.polygons), 'faces', len(L.data.materials), 'surfaces', flush=True)
light = bake_light(L, MOD, 1024 if QUICK else 2048, 24 if QUICK else 96); pack(L, light, MOD, extra)
