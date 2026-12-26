"""
THE WORKBENCH: where everything stands (LAY), the lamps, pictures of it from the game's own cameras, and the light, baked.
    python bench.py look <out dir> [samples] [view ...]     what it will look like (Cycles, from the game's cameras)
    python bench.py bake <public/models/bench> [samples]    the pack the game loads: things, light, and what metal mirrors
Blender axes, metres: x right, z up off the bench top, the unit stands at -y (the game's x, y, z are x, z, -y here).
"""
import sys, os, json, struct, io, math; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../hall'))
from hk import *
# thing, x, y, z, turn about z, x, y, scale
LAY = [
    ['top', 0, 0, 0], ['edge', 0, 0, 0], ['wall', 0, 0, 0], ['board', 0, 0, 0], ['shelf', 0, 0, 0], ['window', 0, 0, 0], ['beyond', 0, 0, 0], ['tube', 1.35, 1.15, 1.30, 12], ['cage', 1.45, 1.55, .93, 0, 0, 0, .8],
    ['cabinet', -.865, .275, 0, 1.5], ['toolbox', -.90, .285, .401, 3], ['vise', -.505, -.205, .001, -9, 0, 0, .9], ['tray', -.765, -.235, 0, 5],
    ['lamp', .60, .20, -.088, 128], ['plane', -.315, .185, 0, 64], ['curls', -.20, .075, .0005], ['nailtin', .335, .215, 0], ['oilcan', .455, .235, 0, -40], ['mug', .635, -.06, 0, -35], ['roll', .725, .02, 0, 10],
    ['pad', .70, -.225, 0, -14, 0, 0, .8], ['spanner', .47, -.215, .001, 70, 0, 0, .62], ['notes', -.75, .3835, .60],
    ['jar_screw', -.565, .285, .589, 14], ['jar_nut', -.475, .30, .589, -8], ['jar_nail', -.385, .28, .589, 5], ['jar_bit', -.295, .30, .589, -20], ['tin_a', -.13, .295, .589, 20], ['drill', .10, .30, .589, 4], ['tin_b', .30, .30, .589, -12], ['spray', .44, .30, .589, 10],
    ['pipe_l', .592, .385, .32, 0], ['socket', .592, .385, .20, 0]]
JARS = [p for p in LAY if p[0].startswith('jar_')]
HOOKS = [[-.03 + (i - 2) * .215, .425 - j * .215 + .08] for j in range(2) for i in range(5)]
LAY += [['hook', x, 0, z] for x, z in HOOKS]
LAMP = dict(at=(.452, .052, .612), to=(.055, -.105, 0), half=62, blend=.55, col=(1.0, .73, .47), w=25.0, r=.034)
FILL = [('AREA', (-.5, -1.5, 1.75), (0, 0, .2), (1.8, .6), (.86, .93, 1.0), 23.0), ('AREA', (1.35, 1.12, 1.24), (1.35, 1.1, 0), (.85, .10), (.82, .93, 1.0), 60.0), ('AREA', (2.9, .95, .5), (1.2, .9, .2), (.6, .8), (1.0, .72, .42), 16.0)]
VIEWS = dict(wide=((0, -1.95, 1.0), 19.5, 0, 30))

def gm(p): p = p + [0] * (7 - len(p)); return Matrix.Translation(p[1:4]) @ Matrix.Rotation(rad(p[4]), 4, 'Z') @ Matrix.Rotation(rad(p[5]), 4, 'X') @ Matrix.Rotation(rad(p[6]), 4, 'Y') @ Matrix.Scale(p[7] if len(p) > 7 else 1, 4)
ME = {}
def thing(n, grey=False):
    if n not in ME:
        d = np.load(f'{WORK}/{n}.npz'); v = d['v'][:, [0, 2, 1]] * [1, -1, 1]; me = bpy.data.meshes.new(n); I = d['i'].reshape(-1, 3); me.from_pydata(v.tolist(), [], I.tolist()); u = me.uv_layers.new(name='u'); U = d['u'][d['i']].copy(); U[:, 1] = 1 - U[:, 1]; u.data.foreach_set('uv', U.astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.normals_split_custom_set_from_vertices((d['n'][:, [0, 2, 1]] * [1, -1, 1]).tolist())
        m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; ims = []
        for k in ('tex', 'mr'):
            f = f'{WORK}/_{n}_{k}.png'; open(f, 'wb').write(d[k].tobytes()); t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f); t.interpolation = 'Closest'; ims.append(t); t.image.colorspace_settings.name = 'sRGB' if k == 'tex' else 'Non-Color'
        s = nt.nodes.new('ShaderNodeSeparateColor'); L = nt.links.new; L(ims[1].outputs[0], s.inputs[0]); L(ims[0].outputs[0], b.inputs['Base Color']); L(s.outputs[1], b.inputs['Roughness']); L(s.outputs[2], b.inputs['Metallic']); L(ims[0].outputs[0], b.inputs['Emission Color']); g = nt.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.inputs[1].default_value = 5.0; L(s.outputs[0], g.inputs[0]); L(g.outputs[0], b.inputs['Emission Strength']); me.materials.append(m); ME[n] = me
    return ME[n]
def put(p, name=None): o = bpy.data.objects.new(name or p[0], thing(p[0])); o.matrix_world = gm(p); bpy.context.scene.collection.objects.link(o); return o
def light(kind, at, to, size, col, w):
    l = bpy.data.lights.new('f', kind); l.color, l.energy = col, w; o = bpy.data.objects.new('f', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
    if kind == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = size
    return o
def lamp():
    o = light('SPOT', LAMP['at'], LAMP['to'], 0, LAMP['col'], LAMP['w']); o.data.spot_size = rad(LAMP['half'] * 2); o.data.spot_blend = LAMP['blend']; o.data.shadow_soft_size = LAMP['r']; o.name = 'LAMP'; return o
def glassmat():
    m = bpy.data.materials.new('gl'); m.use_nodes = True; nt = m.node_tree; [nt.nodes.remove(q) for q in list(nt.nodes)]; a, b, f, x, o = (nt.nodes.new('ShaderNode' + q) for q in ('BsdfTransparent', 'BsdfGlossy', 'Fresnel', 'MixShader', 'OutputMaterial')); a.inputs[0].default_value = (.93, .96, .95, 1); b.inputs['Roughness'].default_value = .03; f.inputs[0].default_value = 1.35; nt.links.new(f.outputs[0], x.inputs[0]); nt.links.new(a.outputs[0], x.inputs[1]); nt.links.new(b.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0]); return m
def scene(glass=True, extra=()):
    sc = reset(); ME.clear(); O = [put(p) for p in LAY if os.path.exists(f'{WORK}/{p[0]}.npz')]; miss = {p[0] for p in LAY if not os.path.exists(f'{WORK}/{p[0]}.npz')}; print('MISSING', miss) if miss else None; [put(p) for p in extra]
    for o in O:
        if o.name.startswith('lamp'): o.visible_shadow = False
    lamp(); [light(*f) for f in FILL]
    if glass:
        g = glassmat(); me = thing('glass').copy(); me.materials.clear(); me.materials.append(g)
        for p in JARS: q = bpy.data.objects.new('g', me); q.matrix_world = gm(p); sc.collection.objects.link(q); q.visible_shadow = False
    W = sc.world or bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.010, .013, .017, 1); W.node_tree.nodes['Background'].inputs[1].default_value = 1; return sc, O
def camera(sc, at, pitch, yaw, fov):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); c.sensor_fit = 'VERTICAL'; c.angle = rad(fov); c.clip_start = .01; o.location = at; o.rotation_euler = (rad(90 - pitch), 0, rad(-yaw)); sc.collection.objects.link(o); sc.camera = o; return o
def look(out, n, names, extra=(), size=(1280, 720)):
    size = tuple(int(q) for q in os.environ['SIZE'].split('x')) if 'SIZE' in os.environ else size; sc, _ = scene(extra=extra); sc.cycles.samples = n; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.render.resolution_x, sc.render.resolution_y = size; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .55
    for k in names: camera(sc, *VIEWS[k]); sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f'{out}/b_{k}.png'; bpy.ops.render.render(write_still=True); print('LOOK', k, flush=True)
if __name__ == '__main__' and sys.argv[1] == 'look': look(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 24, sys.argv[4:] or ['wide'])

# ------------------------------------------------------------------ the light, once and for all
ROOM = dict(top=1024, wall=512, board=512, shelf=512, cabinet=512, edge=512, vise=512, beyond=256, window=256, tray=256, lamp=256, plane=256, notes=128, hook=32, tube=32, cage=64)
def places(S):
    """a square of the light picture for every thing"""
    q = sorted(((ROOM.get(p[0], 128), i) for i, p in enumerate(LAY)), reverse=True); out, x, y, h = {}, 0, 0, 0
    free = [(0, 0, S)]
    for w, i in q:
        free.sort(key=lambda f: f[2]); k = next(k for k, f in enumerate(free) if f[2] >= w); X, Y, F = free.pop(k)
        while F > w: F //= 2; free += [(X + F, Y, F), (X, Y + F, F), (X + F, Y + F, F)]
        out[i] = (X, Y, w)
    return out
def bake(out, n):
    from room import smooth
    os.makedirs(out, exist_ok=True); S = 2048; at = places(S); sc, O = scene(glass=False); sc.cycles.use_light_tree = True; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 5; sc.cycles.sample_clamp_indirect = 5; dg = bpy.context.evaluated_depsgraph_get(); L = {}
    im = bpy.data.images.new('L', S, S, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
    for i, o in enumerate(O):
        o.data = o.data.copy(); u = o.data.uv_layers['u'].data; q = np.empty(len(u) * 2, np.float32); u.foreach_get('uv', q); q = q.reshape(-1, 2); X, Y, w = at[i]; e = .75 / w; l = o.data.uv_layers.new(name='l'); q = np.clip(q, 0, 1) * (1 - 2 * e) + e; q[:, 0] = (q[:, 0] * w + X) / S; q[:, 1] = 1 - (((1 - q[:, 1]) * w + Y) / S); l.data.foreach_set('uv', q.ravel())
    for o in O: o.data.uv_layers.active = o.data.uv_layers['l']; o.data.uv_layers['u'].active_render = True
    for m in bpy.data.materials:
        if not m.use_nodes or m.name not in ME: continue
        nt = m.node_tree; uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'u'; [nt.links.new(uv.outputs[0], t.inputs[0]) for t in nt.nodes if t.type == 'TEX_IMAGE']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t
    lampo = [o for o in O if o.name.startswith('lamp')]; rest = [o for o in O if o not in lampo]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in rest]; bpy.context.view_layer.objects.active = rest[0]; bpy.ops.object.join(); room = bpy.context.view_layer.objects.active; room.data.uv_layers.active = room.data.uv_layers['l']
    fills = [o for o in bpy.data.objects if o.type == 'LIGHT' and o.name != 'LAMP']; glow = [(q, q.inputs[1].default_value) for m in bpy.data.materials if m.use_nodes for q in m.node_tree.nodes if q.type == 'MATH']; bg = sc.world.node_tree.nodes['Background']
    # what bare metal mirrors: the room from over the middle of the bench, without the bulb itself
    c = bpy.data.cameras.new('p'); c.type = 'PANO'; (setattr(c, 'panorama_type', 'EQUIRECTANGULAR') if hasattr(c, 'panorama_type') else setattr(c.cycles, 'panorama_type', 'EQUIRECTANGULAR')); co = bpy.data.objects.new('p', c); c.clip_start = .01; co.location = (.05, -.10, .17); co.rotation_euler = (rad(90), 0, 0); sc.collection.objects.link(co); sc.camera = co; r = sc.render; r.resolution_x, r.resolution_y = 512, 256; sc.cycles.samples = n; sc.cycles.use_denoising = True; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.filepath = f'{WORK}/_pano.exr'; bpy.ops.render.render(write_still=True); print('PANO', flush=True)
    def go(kind, passes):
        sc.cycles.samples = n; sc.cycles.use_denoising = False
        for k, o in enumerate([room] + lampo): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, margin=6, margin_type='EXTEND', use_clear=k == 0)
        a = np.empty(S * S * 4, np.float32); im.pixels.foreach_get(a); L[kind] = a.reshape(S, S, 4)[::-1, :, :3].copy(); print('LIGHT', kind, L[kind].mean(), flush=True)
    go('all', {'DIRECT', 'INDIRECT'}); [setattr(o, 'hide_render', True) for o in fills]; [setattr(q.inputs[1], 'default_value', 0) for q, _ in glow]; bg.inputs[1].default_value = 0; bpy.data.objects['LAMP'].data.color = (1, 1, 1); go('lamp', {'DIRECT'})
    np.savez(f'{WORK}/_light.npz', **L); a = smooth(np.maximum(0, L['all'])); b = smooth(np.maximum(0, L['lamp'])).mean(2); rest = np.maximum(0, a - b[..., None] * LAMP['col']); np.savez(f'{WORK}/_light2.npz', lamp=b, rest=rest); print('SMOOTH', b.max(), rest.max())
KIT = ['stock', 'batten', 'saw_blade', 'saw_grip', 'hammer', 'nail', 'hookstop', 'cutend', 'tray', 'glass']
def pack(out):
    from PIL import Image
    d = np.load(f'{WORK}/_light2.npz'); code = lambda a, k: (np.sqrt(np.clip(a / k, 0, 1)) * 255 + .5).astype(np.uint8); Image.fromarray(np.dstack([code(d['lamp'], 4)] * 3)).save(f'{out}/wood_l.webp', quality=92, method=6); Image.fromarray(code(d['rest'], 4)).save(f'{out}/wood_r.webp', quality=93, method=6)
    im = bpy.data.images.load(f'{WORK}/_pano.exr', check_existing=False); im.colorspace_settings.name = 'Non-Color'; W, H = im.size; q = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(q); P = q.reshape(H, W, 4)[::-1, :, :3]; dn = lambda a, k: a.reshape(a.shape[0] // k, k, a.shape[1] // k, k, 3).mean((1, 3))
    def dirs(w, h): u, v = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); a, e = (u - .5) * 2 * PI, (.5 - v) * PI; return np.stack([np.sin(a) * np.cos(e), np.sin(e), -np.cos(a) * np.cos(e)], 2).reshape(-1, 3), np.cos(e).reshape(-1)
    s = dn(P, 4); D, w = dirs(128, 64); C = s.reshape(-1, 3); L = [dn(P, 2)]
    for ex, (a, b) in ((420, (256, 128)), (34, (128, 64)), (6, (64, 32)), (1, (64, 32))):
        T, _ = dirs(a, b); o = np.zeros((a * b, 3), np.float32)
        for k in range(0, len(T), 1024): m = np.maximum(0, T[k:k + 1024] @ D.T).astype(np.float32) ** ex * w; o[k:k + 1024] = m @ C / m.sum(1, keepdims=True)
        o = o.reshape(b, a, 3); L.append(np.asarray(Image.merge('RGB', [Image.fromarray(np.uint8(code(o[..., j], 16))).resize((256, 128), Image.BICUBIC) for j in range(3)])) if a != 256 else code(o, 16))
    L[0] = code(L[0], 16); Image.fromarray(np.concatenate(L)).save(f'{out}/wood_p.png', optimize=True)
    J, B = dict(things={}, place=[], lamp=dict(at=[LAMP['at'][0], LAMP['at'][2], -LAMP['at'][1]], to=[LAMP['to'][0], LAMP['to'][2], -LAMP['to'][1]], half=LAMP['half'], blend=LAMP['blend'], col=LAMP['col'], k=LAMP['w'] / (4 * PI * PI), r=LAMP['r']), glass=[]), bytearray()
    def add(b): o = len(B); B.extend(b + b'\0' * (-len(b) % 4)); return [o, len(b)]
    fl = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1.0]]); g = lambda p: [round(float(v), 5) for v in (fl @ np.array(gm(p)) @ np.linalg.inv(fl)).T.ravel()]
    for n in sorted({p[0] for p in LAY} | {k for k in KIT if os.path.exists(f'{WORK}/{k}.npz')}):
        d = np.load(f'{WORK}/{n}.npz'); v, no, u, i = d['v'], d['n'], d['u'], d['i']; k = float(np.abs(v).max()); p = np.zeros((len(v), 4), '<i2'); p[:, :3] = np.round(v / k * 32767); q = np.zeros((len(v), 4), 'i1'); q[:, :3] = np.round(no * 127); J['things'][n] = dict(k=k, n=len(v), t=len(i), p=add(p.tobytes()), q=add(q.tobytes()), u=add(np.round(np.clip(u, 0, 1) * 65535).astype('<u2').tobytes()), i=add(i.astype('<u2').tobytes()), c=add(d['tex'].tobytes()), m=add(d['mr'].tobytes())); assert len(v) < 65536
    at = places(2048); J['place'] = [[p[0], g(p), *[round(q / 2048, 6) for q in at[i]]] for i, p in enumerate(LAY)]; J['glass'] = [g(p) for p in JARS]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f'{out}/wood.bin', 'wb').write(struct.pack('<II', 0x48434E42, len(j)) + j + bytes(B)); print('PACK', len(J['things']), 'things', (len(j) + len(B)) // 1024, 'KB', [(f, os.path.getsize(f'{out}/{f}') // 1024) for f in os.listdir(out)])
if __name__ == '__main__' and sys.argv[1] == 'bake': bake(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 64); pack(sys.argv[2])
if __name__ == '__main__' and sys.argv[1] == 'pack': pack(sys.argv[2])
