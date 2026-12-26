# ONE THING FOR ONE NODE of the skill tree (round 43). A finished CC0 model comes in; one light game model goes out:
#   its pieces joined into a single mesh and welded, thinned by collapsing edges where the shape does not need them, with
#   hard edges kept hard; unwrapped afresh; then its colour, the shade in its corners, the worn light on its edges and the
#   fine relief of its normal map are baked with Cycles into one small texture, levelled so it reads at eighty pixels, and
#   brought down to a short palette. Its metal and polish go into a second, smaller one.
#   python node.py job.json          [{key, src, turn, only, cut, over, out, real, tris}]     turn: 'x,y,z' degrees, or 'flat:angle,x,y*fat'
# `real`: a thing for the scenes instead: kept at its own size in metres, standing on its floor, its middle over the origin.
import bpy, json, math, os, re, struct, sys, io
import numpy as np
from mathutils import Matrix, Vector, Euler
from PIL import Image

TEX, MR, TRIS = 256, 128, 3000

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 24; s.cycles.use_denoising = False
    s.render.bake.margin = 6; s.render.bake.use_selected_to_active = True; s.render.bake.use_clear = True
    return s

def load(src, only, cut='', over=None):
    if src.startswith('made:'): sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import made; made.make(src[5:])
    else: bpy.ops.import_scene.gltf(filepath=src)
    ms = [o for o in bpy.data.objects if o.type == 'MESH']
    if only: ms = [o for o in ms if re.search(only, o.name)] or ms
    for o in ms:
        if o.data.shape_keys: o.shape_key_clear()
        o.data = o.data.copy(); w = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix(); o.data.transform(w)
        if w.determinant() < 0: o.data.flip_normals()
    for o in list(bpy.data.objects):
        if o not in ms: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.modifiers.clear()
    if cut: # a pane that would hide what is behind it
        import bmesh
        b = bmesh.new(); b.from_mesh(o.data); no = {i for i, m in enumerate(o.data.materials) if m and re.search(cut, m.name, re.I)}; bmesh.ops.delete(b, geom=[f for f in b.faces if f.material_index in no], context='FACES'); b.to_mesh(o.data); b.free()
    if over is not None: # only what stands above this height, in its own metres
        import bmesh
        b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z < over], context='VERTS'); b.to_mesh(o.data); b.free()
    P = np.array([v.co for v in o.data.vertices]); lo, hi = P.min(0), P.max(0); k = 1 / (hi - lo).max()
    o.data.transform(Matrix.Diagonal((k, k, k, 1)) @ Matrix.Translation(-Vector((lo + hi) / 2))); o['k'] = float(k); return o

def thin(h, TRIS=TRIS):
    l = h.copy(); l.data = h.data.copy(); l.name = 'low'; bpy.context.collection.objects.link(l)
    bpy.ops.object.select_all(action='DESELECT'); l.select_set(True); bpy.context.view_layer.objects.active = l
    if l.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.0006); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
    n = len(l.data.polygons)
    if n > TRIS:
        m = l.modifiers.new('d', 'DECIMATE'); m.ratio = TRIS / n; bpy.ops.object.modifier_apply(modifier='d')
    l.data.materials.clear(); m = bpy.data.materials.new('low'); m.use_nodes = True; l.data.materials.append(m)
    for p in l.data.polygons: p.material_index = 0
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(42))
    while len(l.data.uv_layers): l.data.uv_layers.remove(l.data.uv_layers[0])
    l.data.uv_layers.new(name='u'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.006, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=0.006, rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT'); return l

def sock(nt, s, val):
    """what feeds a socket: its link, or a constant"""
    if s is not None and s.is_linked: return s.links[0].from_socket
    if val == 'c':
        n = nt.nodes.new('ShaderNodeRGB'); n.outputs[0].default_value = tuple(s.default_value) if s is not None else (.6, .6, .6, 1); return n.outputs[0]
    n = nt.nodes.new('ShaderNodeValue'); n.outputs[0].default_value = float(s.default_value) if s is not None else 0.5; return n.outputs[0]

def views(h):
    """per material: what can be looked at instead of its shading"""
    V = []
    for m in h.data.materials:
        if m is None or not m.use_nodes: continue
        nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' ); em = nt.nodes.new('ShaderNodeEmission')
        col = sock(nt, b.inputs['Base Color'] if b else None, 'c'); met = sock(nt, b.inputs['Metallic'] if b else None, 'v'); ro = sock(nt, b.inputs['Roughness'] if b else None, 'v'); nr = b.inputs['Normal'] if b else None
        def ao(dist, inside):
            a = nt.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 16; a.inside = inside; a.inputs['Distance'].default_value = dist; a.only_local = False
            if nr is not None and nr.is_linked and not inside: nt.links.new(nr.links[0].from_socket, a.inputs['Normal'])
            return a.outputs['AO']
        g = nt.nodes.new('ShaderNodeNewGeometry'); d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; nt.links.new(g.outputs['Normal'], d.inputs[1])
        if nr is not None and nr.is_linked: nt.links.new(nr.links[0].from_socket, d.inputs[0])
        else: nt.links.new(g.outputs['Normal'], d.inputs[0])
        al = b.inputs['Alpha'] if b else None
        V.append((nt, em, out, dict(col=col, met=met, ro=ro, ao=ao(0.22, False), edge=ao(0.035, True), cav=d.outputs['Value'], al=sock(nt, al, 'v') if al is not None else None)))
    return V

def bake(sc, h, l, V, what, size, samples=1):
    sc.cycles.samples = samples; im = bpy.data.images.new(what, size, size, float_buffer=True, alpha=True); nt = l.data.materials[0].node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t; im.colorspace_settings.name = 'Non-Color'
    for n, em, out, v in V: n.links.new(v[what], em.inputs['Color']); n.links.new(em.outputs[0], out.inputs['Surface'])
    bpy.ops.object.select_all(action='DESELECT'); h.select_set(True); l.select_set(True); bpy.context.view_layer.objects.active = l
    bpy.ops.object.bake(type='EMIT', cage_extrusion=0.03, max_ray_distance=0.14, use_selected_to_active=True, margin=8 if size > 200 else 4)
    a = np.array(im.pixels[:], dtype=np.float32).reshape(size, size, 4)[::-1]; bpy.data.images.remove(im); nt.nodes.remove(t); return a

def fill(a, on):
    """texels no ray reached take the nearest that one did"""
    a, on = a.copy(), on.copy()
    for _ in range(40):
        if on.all(): break
        s = np.zeros_like(a); n = np.zeros(on.shape, np.float32)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)): m = np.roll(on, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * m[..., None]; n += m
        g = ~on & (n > 0); a[g] = s[g] / n[g][:, None]; on |= g
    return a

lum = lambda c: c @ np.array([.2126, .7152, .0722], dtype=np.float32)
def grade(col, ao, edge, cav, met):
    c = np.clip(col[..., :3], 0, 1); on = col[..., 3] > 0.5; L = lum(c); q = np.sort(L[on]) if on.any() else np.array([.2, .5])
    mid, hi = max(1e-3, q[int(len(q) * .5)]), max(1e-3, q[int(len(q) * .96)])
    # its own light and dark kept, but its middle brought up to where it reads small
    g = math.log(0.2) / math.log(min(0.9, max(0.004, mid / hi * 0.62))); k = np.clip(L / hi * 0.62, 1e-5, 1.4) ** min(1.15, max(0.42, g)); c = c * (k / np.maximum(L, 1e-5))[..., None]
    s = lum(c)[..., None]; c = s + (c - s) * 1.28; A = np.clip(ao[..., :1], 0, 1); E = np.clip((1 - edge[..., :1]) * 1.5 - 0.25, 0, 1); C = np.clip(cav[..., :1], 0, 1) ** 5
    c = c * (0.30 + 0.70 * A ** 1.3) * (0.42 + 0.62 * C); c = c + E * (0.10 + 0.55 * c + 0.12 * met[..., :1]); c = np.clip(c, 0, 1); s = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055); return (np.clip(s, 0, 1) * 255).astype(np.uint8)

def png(a, colours=0):
    im = Image.fromarray(a, 'RGB'); im = im.quantize(colours, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE) if colours else im; b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return b.getvalue()

def write(l, turn, base, mr, out, real=0.0):
    me = l.data; me.calc_loop_triangles(); uv = me.uv_layers[0].data; cn = me.corner_normals; T = np.array([list(t.loops) for t in me.loop_triangles]).reshape(-1); vi = np.array([me.loops[int(i)].vertex_index for i in T]); co = np.array([v.co for v in me.vertices], dtype=np.float32)
    P = co[vi]; N = np.array([cn[int(i)].vector for i in T], dtype=np.float32); U = np.array([uv[int(i)].uv for i in T], dtype=np.float32); U[:, 1] = 1 - U[:, 1]
    # Blender is z up; the game y up. Then its best side, and its own middle and size
    P, N = P[:, [0, 2, 1]] * [1, 1, -1], N[:, [0, 2, 1]] * [1, 1, -1]; flat = turn.startswith('flat:')
    if flat: # a long flat thing: its longest way laid at an angle in the picture, its thinnest way toward the eye, then turned a little; `fat`: that much thicker than it is, so it holds its own when small
        turn, fat = turn[5:].split('*'); fat = float(fat); q = P - (P.min(0) + P.max(0)) / 2; w, E = np.linalg.eigh(np.cov(q.T)); B = np.stack([E[:, 2], E[:, 1], np.cross(E[:, 2], E[:, 1])]); P, N = (q @ B.T) * [1, fat, fat], (N @ B.T) * [1, 1 / fat, 1 / fat]; a, x, y = [math.radians(float(q)) for q in turn.split(',')]; R0 = np.array(Matrix.Rotation(a, 3, 'Z') @ Matrix.Rotation(x, 3, 'X') @ Matrix.Rotation(y, 3, 'Y')); P, N = P @ R0.T, N @ R0.T; turn = '0,0,0'
    x, y, z = [math.radians(float(q)) for q in turn.split(',')]; R = np.array(Matrix.Rotation(z, 3, 'Z') @ Matrix.Rotation(x, 3, 'X') @ Matrix.Rotation(y, 3, 'Y')); P, N = P @ R.T, N @ R.T
    lo, hi = P.min(0), P.max(0); size = 1.0
    if real: P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) / real; size = float(np.abs(P).max()); P = P / size
    else: P = (P - (lo + hi) / 2) / max(hi[1] - lo[1], (hi[0] - lo[0]) * 0.94)
    key = np.round(np.concatenate([P * 8000, N * 60, U * 4000], 1)).astype(np.int32); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); P, N, U = P[first].astype('<f4'), N[first], U[first]; I = inv.reshape(-1).astype('<u2' if len(first) < 65536 else '<u4'); N /= np.maximum(1e-6, np.linalg.norm(N, axis=1, keepdims=True)); N8 = np.zeros((len(N), 4), 'i1'); N8[:, :3] = np.round(N * 127)
    U16 = np.clip(np.round(U * 65535), 0, 65535).astype('<u2'); S = np.clip(np.round(P * 32000), -32767, 32767).astype('<i2'); s4 = np.zeros((len(S), 4), '<i2'); s4[:, :3] = S; B, views_ = b'', []
    def add(d, t=None):
        nonlocal B; off = len(B); B += d + b'\0' * (-len(d) % 4); v = dict(buffer=0, byteOffset=off, byteLength=len(d)); 
        if t: v['target'] = t[0]; v.update({'byteStride': t[1]} if t[1] else {})
        views_.append(v); return len(views_) - 1
    a = add(s4.tobytes(), (34962, 8)); b = add(N8.tobytes(), (34962, 4)); c = add(U16.tobytes(), (34962, 4)); d = add(I.tobytes(), (34963, 0)); e = add(base); f = add(mr); mn, mx = S.min(0), S.max(0)
    J = dict(asset=dict(version='2.0', generator='limbo tree/node.py'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, scale=[1.0239688 * size] * 3)], meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2), indices=3, material=0)])],
        accessors=[dict(bufferView=a, componentType=5122, normalized=True, count=len(S), type='VEC3', min=[int(q) for q in mn], max=[int(q) for q in mx]), dict(bufferView=b, componentType=5120, normalized=True, count=len(S), type='VEC3'), dict(bufferView=c, componentType=5123, normalized=True, count=len(S), type='VEC2'), dict(bufferView=d, componentType=5123 if I.dtype.itemsize == 2 else 5125, count=len(I), type='SCALAR')],
        materials=[dict(pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=1)))], textures=[dict(source=0, sampler=0), dict(source=1, sampler=1)], samplers=[dict(magFilter=9728, minFilter=9987), dict(magFilter=9729, minFilter=9987)], images=[dict(bufferView=e, mimeType='image/png'), dict(bufferView=f, mimeType='image/png')], bufferViews=views_, buffers=[dict(byteLength=len(B))])
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B); return len(I) // 3, len(S)

def main():
    for q in json.load(open(sys.argv[1])):
        try:
            sc = reset(); h = load(q['src'], q['only'], q.get('cut'), q.get('over')); n0 = len(h.data.polygons); l = thin(h, q.get('tris') or TRIS); V = views(h); col = bake(sc, h, l, V, 'col', TEX); met = bake(sc, h, l, V, 'met', TEX); ro = bake(sc, h, l, V, 'ro', TEX); ao = bake(sc, h, l, V, 'ao', TEX, 6); ed = bake(sc, h, l, V, 'edge', TEX, 6); cav = bake(sc, h, l, V, 'cav', TEX)
            # (a ray that missed leaves nothing at all: no shade in its corner either)
            on = (col[..., 3] > 0.5) & (ao[..., 0] > 0.004); col, met, ro, ao, ed, cav = [fill(q, on) for q in (col, met, ro, ao, ed, cav)]; col[..., 3] = np.maximum(on, 0.0)
            base = png(grade(col, ao, ed, cav, met), 64); r = np.zeros((TEX, TEX, 3), np.uint8); r[..., 1] = np.clip(ro[..., 0] * 255, 0, 255); r[..., 2] = np.clip(met[..., 0] * 255, 0, 255); r = np.array(Image.fromarray(r).resize((MR, MR), Image.BILINEAR)) // 16 * 16
            t, v = write(l, q['turn'], base, png(r), q['out'], h['k'] if q.get('real') else 0.0); print('MODEL', q['key'], n0, '->', t, v, os.path.getsize(q['out']) // 1024, 'KB', flush=True)
        except Exception as e:
            import traceback; print('FAIL', q['key'], repr(e)[:300], traceback.format_exc().splitlines()[-3][:200], flush=True)
main()
