"""
The UI objects' kit (round 44): the wrist unit, the survey table, the death drawer, the bench machine, the icons.
They fill the screen, so unlike the world's models (blkit.finish_pixel) nothing is decimated: the mesh is modelled
clean, its whole look is made by procedural bake materials (enamel that chips to the metal at its edges, scratches,
grime in the corners, rust runs, a painted light from the top left), baked at twice the size and brought down to one
crisp pixel texture of few colours. Sizes are in millimetres (mm() at the end turns them into metres).

  mat(name, base, edge, ...)   a bake material          slab(...)   a front-facing plate: an outline pushed out along +z
  ring(...) dial(...) screw(...) knob(...) wrap(...)     the machine kit's shapes
  finish_ui(objs, name, size)  unwrap, bake, quantise, export public/models/ui/<name>.glb
"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from blkit import *
import blkit as _bk

L_KEY = (-0.42, 0.62, 0.66)
LIT = [False]          # True: materials are rendered under lamps (the icons) instead of baked

# the parts of a model are built on top of each other at the origin: each one's corners are its own. icons.py turns it off
LOCAL = True
def mat(name, base, edge=None, chips=0.55, chip_w=0.9, blotch=0.16, scratch=0.25, grime=0.55, grime_c=0x1a140c, ao=5.0, rust=0.0, streak=0.0,
        light=0.32, grain=0.06, scale=1.0, surf='paint', two=None, decal=None, weave=None, rib=None, glow=0.0, alpha=1.0):
    """base / edge hex. chips: how much of the edges is worn to `edge`, chip_w how far in (mm); blotch: broad colour
    drift; scratch: fine lines; grime: dirt in the corners (ao mm); rust: patches; streak: dirt runs down; light: the
    painted light from the top left; two: a second colour mixed in broad patches; rib: (axis, period, amount)"""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; K = nt.links
    for x in list(N): N.remove(x)
    def nd(t, **kw):
        x = N.new(t)
        for k, v in kw.items(): setattr(x, k, v)
        return x
    def put(sock, v):
        if hasattr(v, 'links'): K.new(v, sock)
        else: sock.default_value = v
    def ma(op, a, b=0.0, clampit=False):
        x = nd('ShaderNodeMath', operation=op, use_clamp=clampit); put(x.inputs[0], a); put(x.inputs[1], b); return x.outputs[0]
    def mr(v, lo, hi, a=0.0, b=1.0, soft=True):
        x = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP' if soft else 'LINEAR')
        put(x.inputs['Value'], v); x.inputs['From Min'].default_value = lo; x.inputs['From Max'].default_value = hi
        x.inputs['To Min'].default_value = a; x.inputs['To Max'].default_value = b
        return x.outputs[0]
    def rgb(h):
        x = nd('ShaderNodeRGB'); r, g, b = srgb(h); x.outputs[0].default_value = (r ** 2.2, g ** 2.2, b ** 2.2, 1); return x.outputs[0]
    def mix(a, b, t, mode='MIX'):
        x = nd('ShaderNodeMix', data_type='RGBA', blend_type=mode); put(x.inputs[0], t); put(x.inputs[6], a); put(x.inputs[7], b); return x.outputs[2]
    tc = nd('ShaderNodeTexCoord').outputs['Object']
    def noise(sc, det=4, rough=0.6, stretch=None, dist=0.0):
        v = tc
        if stretch:
            mp = nd('ShaderNodeMapping'); K.new(tc, mp.inputs['Vector']); mp.inputs['Scale'].default_value = stretch; v = mp.outputs[0]
        x = nd('ShaderNodeTexNoise'); K.new(v, x.inputs['Vector']); x.inputs['Scale'].default_value = sc * scale
        x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = rough; x.inputs['Distortion'].default_value = dist
        return x.outputs['Fac']
    geo = nd('ShaderNodeNewGeometry')
    c = rgb(base)
    if decal is not None:
        uv = nd('ShaderNodeUVMap', uv_map='decal'); im = nd('ShaderNodeTexImage', image=decal, interpolation='Closest', extension='CLIP')
        K.new(uv.outputs['UV'], im.inputs['Vector']); c = mix(c, im.outputs['Color'], im.outputs['Alpha'])
    if two is not None: c = mix(c, rgb(two), mr(noise(0.03, 3, 0.7, dist=1.0), 0.44, 0.6))
    if blotch: c = mix(c, rgb(0x000000), mr(noise(0.06, 5, 0.65), 0.35, 0.75, 0.0, blotch * 1.6)); c = mix(c, rgb(0xfff0c8), mr(noise(0.045, 4, 0.6, (1, 1, 1.3)), 0.52, 0.8, 0.0, blotch * 0.8))
    if rib:
        ax, per, amt = rib; w = nd('ShaderNodeTexWave', wave_type='BANDS', bands_direction={'x': 'X', 'y': 'Z', 'z': 'Y'}[ax], wave_profile='SIN'); K.new(tc, w.inputs['Vector']); w.inputs['Scale'].default_value = 0.6283 / per * 0.5
        c = mix(c, rgb(0x000000), mr(w.outputs['Fac'], 0.0, 1.0, amt, 0.0))
    if weave:
        per, amt = weave
        for d in ('X', 'Z'):
            w = nd('ShaderNodeTexWave', wave_type='BANDS', bands_direction=d, wave_profile='SIN'); K.new(tc, w.inputs['Vector']); w.inputs['Scale'].default_value = 0.6283 / per * 0.5
            c = mix(c, rgb(0x000000), mr(w.outputs['Fac'], 0.0, 0.7, amt, 0.0))
    if scratch:
        for st, sd in (((1.0, 1.0, 0.045), 1.2), ((0.06, 1.0, 1.0), 1.0)):
            c = mix(c, rgb(edge if edge is not None else 0xffffff), ma('MULTIPLY', mr(noise(sd, 2, 0.5, st, 0.4), 0.69, 0.73), mr(noise(0.07, 2), 0.45, 0.6, 0.0, scratch)))
    if streak:
        c = mix(c, rgb(grime_c), ma('MULTIPLY', mr(noise(0.35, 3, 0.6, (1, 1, 0.07)), 0.5, 0.72), streak))
    if rust:
        r = mr(noise(0.16, 6, 0.7), 0.56, 0.66); c = mix(c, rgb(0x7a3a14), ma('MULTIPLY', r, rust)); c = mix(c, rgb(0xb8622a), ma('MULTIPLY', mr(noise(0.5, 4, 0.7), 0.6, 0.68), ma('MULTIPLY', r, rust)))
    if edge is not None and chips:
        bv = nd('ShaderNodeBevel', samples=8); bv.inputs['Radius'].default_value = chip_w
        dt = nd('ShaderNodeVectorMath', operation='DOT_PRODUCT'); K.new(bv.outputs[0], dt.inputs[0]); K.new(geo.outputs['Normal'], dt.inputs[1])
        e = mr(dt.outputs['Value'], 0.80, 0.985, 1.0, 0.0); cv = mr(geo.outputs['Pointiness'], 0.47, 0.5, 0.0, 1.0)
        k = ma('MULTIPLY', ma('MULTIPLY', e, cv), mr(noise(0.42, 5, 0.7), 0.62 - chips * 0.4, 0.70 - chips * 0.4))
        c = mix(c, rgb(edge), k)
        # odd chips out on the flats
        ch = ma('MULTIPLY', mr(noise(0.24, 6, 0.75), 0.665, 0.68), min(1.0, chips * 1.2)); c = mix(c, rgb(edge), ch)
    if grain: c = mix(c, rgb(0x000000), mr(noise(1.1, 3, 0.8), 0.3, 0.7, grain * 2, 0.0))
    if grime:
        a = nd('ShaderNodeAmbientOcclusion', samples=16, only_local=LOCAL); a.inputs['Distance'].default_value = ao
        k = ma('MULTIPLY', mr(a.outputs['AO'], 0.25, 0.95, 1.0, 0.0), mr(noise(0.2, 4), 0.25, 0.7, 0.7, 1.0)); c = mix(c, rgb(grime_c), ma('MULTIPLY', k, grime * 1.25, True))
    if light and not LIT[0]:
        # (the light comes from the top left in game axes: Blender's is (x, -z, y))
        ld = nd('ShaderNodeVectorMath', operation='DOT_PRODUCT'); K.new(geo.outputs['Normal'], ld.inputs[0]); lx, ly, lz = L_KEY; ld.inputs[1].default_value = (lx, -lz, ly)
        c = mix(c, rgb(0x000000), mr(ld.outputs['Value'], -0.6, 0.66, light * 1.5, 0.0, False)); c = mix(c, rgb(0xfff2d0), mr(ld.outputs['Value'], 0.7, 1.0, 0.0, light * 0.7))
    o = nd('ShaderNodeOutputMaterial')
    if LIT[0]:
        em = nd('ShaderNodeBsdfPrincipled'); K.new(c, em.inputs['Base Color']); r, me_ = {'steel': (0.34, 0.75), 'paint': (0.42, 0.0), 'glass': (0.1, 0.0), 'plastic': (0.4, 0.0), 'paper': (0.9, 0.0), 'cloth': (0.95, 0.0)}.get(surf, (0.7, 0.0)); em.inputs['Roughness'].default_value = r; em.inputs['Metallic'].default_value = me_
        if glow: K.new(c, em.inputs['Emission Color']); em.inputs['Emission Strength'].default_value = glow
        if alpha < 1: em.inputs['Alpha'].default_value = alpha
    else: em = nd('ShaderNodeEmission'); K.new(c, em.inputs['Color'])
    K.new(em.outputs[0], o.inputs['Surface'])
    m['surf_'] = SURF.get(surf, 0); m['gloss'] = 0.0
    return m

# ---------------------------------------------------------------------------------------------------- shapes (mm)
def chamfer(w, h, c, cx=0.0, cy=0.0):
    x, y = w / 2, h / 2
    return [(cx + a, cy + b) for a, b in ((-x + c, -y), (x - c, -y), (x, -y + c), (x, y - c), (x - c, y), (-x + c, y), (-x, y - c), (-x, -y + c))]
def rect(w, h, cx=0.0, cy=0.0): return [(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)]
def circ(r, n=28, cx=0.0, cy=0.0, a0=0.0): return [(cx + r * math.cos(a0 + i / n * 2 * math.pi), cy + r * math.sin(a0 + i / n * 2 * math.pi)) for i in range(n)]
def slab(name, pts, z0, z1, m, bevel=0.0, holes=(), segs=2, at=None, sharp=0.6):
    """a plate facing the viewer: an (x, y) outline from z0 to z1; holes: (outline, floor z) pockets, floor None cuts through"""
    ob = extrude(name, [(x, -y) for x, y in pts], z1 - z0); xform(ob, M(T(0, 0, z0), RX(math.pi / 2)))
    for i, (h, fl) in enumerate(holes):
        f = z0 - 2 if fl is None else fl
        ct = extrude(name + '_c%d' % i, [(x, -y) for x, y in h], z1 + 3 - f); xform(ct, M(T(0, 0, f), RX(math.pi / 2))); boolean(ob, ct)
    if bevel: bevel_mod(ob, bevel, segs, 0.5)
    if at is not None: xform(ob, at)
    shade(ob, sharp); give(ob, m); return ob
def turn(name, prof, m, segs=32, at=None, sharp=0.6, bevel=0.0):
    """a turned piece facing the viewer: [(r, z), ...] round the z axis"""
    ob = lathe(name, prof, segs); 
    if bevel: bevel_mod(ob, bevel, 2, 0.5)
    xform(ob, M(at if at is not None else np.eye(4), RX(math.pi / 2))); shade(ob, sharp); give(ob, m); return ob
def screw(name, x, y, z, r, m, a=0.4):
    ob = turn(name, [(0, 0), (r * 1.05, 0), (r * 1.05, r * 0.35), (r * 0.8, r * 0.62), (0, r * 0.68)], m, 14)
    s = box(name + 's', (0, 0, r * 0.75), (r * 1.5, r * 0.26, r * 0.5)); xform(s, RZ(a)); boolean(ob, s); shade(ob, 0.5)
    xform(ob, T(x, y, z)); return ob
def tube(name, pts, r, m, n=60, sides=10):
    path = [np.asarray(p, float) for p in catmull(pts, n)[0]]; d = np.abs(path[-1] - path[0]); up = (0, 0, 1) if d[1] > max(d[0], d[2]) else (0, 1, 0)
    ob = sweep(name, None, lambda t: [(math.cos(a) * r, math.sin(a) * r) for a in np.linspace(0, 2 * math.pi, sides + 1)[:-1]], path=path, up=up, caps=True); shade(ob); give(ob, m); return ob
def weld(objs, name): return join([o for o in objs if o is not None], name)

def finish_ui(objs, name, size=1024, fam=14, levels=7, sat=1.16, dither=0.22, gain=1.35, spread=0.55, ss=2, density=None, scale=0.001, angle=50, smooth=0.35, edges=True, margin=0.003):
    """objs keep their meshes as modelled; one pixel texture of size x size, each colour family on its own ramp"""
    for o in objs:
        if not np.isfinite(get_co(o)).all(): raise RuntimeError('[uikit] %s has NaN vertices' % o.name)
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(o.data); bm.free()
    unwrap(objs, margin=margin, angle=angle, density=density)
    S = size * ss
    img = bpy.data.images.new(name + '_hi', S, S, alpha=True); img.colorspace_settings.name = 'sRGB'; img.pixels.foreach_set(np.zeros(S * S * 4, np.float32))
    seen = set()
    for o in objs:
        for m in o.data.materials:
            if m is None or m.name in seen: continue
            seen.add(m.name); tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; m.node_tree.nodes.active = tn
    activate(objs[0], objs[1:]); bpy.ops.object.bake(type='EMIT', margin=0, use_clear=False)
    px = np.empty(S * S * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(S, S, 4)
    blk = px.reshape(size, ss, size, ss, 4).transpose(0, 2, 1, 3, 4).reshape(size, size, ss * ss, 4)
    a = blk[..., 3]; cov = a.mean(-1) > 0.2
    rgb = np.clip((blk[..., :3] * a[..., None]).sum(2) / np.maximum(1e-6, a.sum(-1))[..., None], 0, 1)
    out, F, Lv, ramps = pixel_quantise(rgb, cov, fam, levels, sat, dither, gain, spread, smooth=smooth, fblur=1)
    if edges:
        vx, cc = _bk._edge_masks(objs, size, 0.5)
        for (msk, d) in ((vx, 1), (cc, -1)):
            m = msk & cov & (F >= 0)
            for y, x in zip(*np.nonzero(m)):
                R = ramps[F[y, x]]
                if R is not None: out[y, x] = R[int(np.clip(Lv[y, x] + d, 0, len(R) - 1))]
    out = _bk._dilate(out, cov, 4)
    fin = bpy.data.images.new(name + '_albedo', size, size, alpha=False); fin.colorspace_settings.name = 'sRGB'
    fin.pixels.foreach_set(np.concatenate([out, np.ones((size, size, 1))], -1).astype(np.float32).ravel()); fin.pack()
    for o in objs: set_co(o, get_co(o) * scale)
    finalize(objs, fin, name); export(objs, size)
    print('[uikit] %s: %d px, %d tris' % (name, size, sum(tris(o) for o in objs)))
