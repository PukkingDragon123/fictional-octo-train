"""
THE CORPORATE KIT (round 45): every screen's metal, enamel, rubber, brass, glass and paper, and the camera that turns a
Blender scene into the game's 2D interface, in the look of docs/style/ui-style.png. One unit is one pixel of the page
(x right, y up, z to the viewer, the page's plane at z = 0). The camera stands EL above the plane, so a thing that comes
out of it shows its top, lit from the top left; the plane itself maps one to one.

  pm(name, base, ...)          a lit material: worn at its edges, dirty in its corners, scratched, brushed or pebbled
  Plates(out)                  .plate(name, w, h, objs)   a picture with no transparency
                               .sprite(name, w, h, objs)  a cut-out with its outline and its own dithered shadow
                               .frames(name, w, h, objs, n, pose)   the same in n poses, side by side
                               .save(name)                public/art/ui/<name>.png + .json
  bake(objs, name, size)       the same look baked on a model that is looked at from the front (the wrist unit, the projector)
"""
import json
from uikit import *
import blkit as _bk
from PIL import Image

EL = 0.36                                   # how far the camera stands above the plane (radians)
OUTL = (0.045, 0.040, 0.038)
_id = [0]
def nid(): _id[0] += 1; return _id[0]

# ------------------------------------------------------------------------------------------------ materials
def pm(name, base, metal=0.0, rough=0.42, wear=0.0, under=0xa9aeb0, under_metal=1.0, wear_w=0.9, chips=0.0, grime=0.5, grime_c=0x15120e, ao=6.0,
       scratch=0.0, brush=None, pebble=0.0, pebble_s=0.9, mottle=0.10, stain=0.0, stain_c=0x4a3a28, streak=0.0, spec=0.5, coat=0.0, glow=0.0, decal=None,
       rib=None, weave=None, alpha=1.0, sheen=0.0, tarnish=None, seed=0.0):
    """wear: how much of the edges is rubbed through to `under`; chips: odd chips on the flats; grime: dirt within `ao`
    of a corner; brush: 'x' 'y' or 'r' (turned); pebble: hammered or moulded skin; stain: broad soft marks; rib: (axis, period,
    depth); tarnish: a second metal colour in the lows; decal: a picture laid by the uv layer 'decal'"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; K = nt.links
    for x in list(N): N.remove(x)
    def nd(t, **kw):
        x = N.new(t)
        for k, v in kw.items(): setattr(x, k, v)
        return x
    def put(s, v):
        if hasattr(v, 'links'): K.new(v, s)
        else: s.default_value = v
    def ma(op, a, b=0.0, c=False): x = nd('ShaderNodeMath', operation=op, use_clamp=c); put(x.inputs[0], a); put(x.inputs[1], b); return x.outputs[0]
    def mr(v, lo, hi, a=0.0, b=1.0, soft=True):
        x = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP' if soft else 'LINEAR'); put(x.inputs['Value'], v)
        for k, q in (('From Min', lo), ('From Max', hi), ('To Min', a), ('To Max', b)): x.inputs[k].default_value = q
        return x.outputs[0]
    def rgb(h): x = nd('ShaderNodeRGB'); r, g, b = srgb(h); x.outputs[0].default_value = (r ** 2.2, g ** 2.2, b ** 2.2, 1); return x.outputs[0]
    def mix(a, b, t, mode='MIX'): x = nd('ShaderNodeMix', data_type='RGBA', blend_type=mode); put(x.inputs[0], t); put(x.inputs[6], a); put(x.inputs[7], b); return x.outputs[2]
    oi = nd('ShaderNodeObjectInfo'); co = nd('ShaderNodeTexCoord').outputs['Object']
    off = nd('ShaderNodeVectorMath', operation='SCALE'); cx = nd('ShaderNodeCombineXYZ'); put(cx.inputs[0], ma('MULTIPLY', oi.outputs['Random'], 913.0)); put(cx.inputs[1], ma('MULTIPLY', oi.outputs['Random'], 377.0)); put(cx.inputs[2], seed * 57.0)
    add = nd('ShaderNodeVectorMath', operation='ADD'); K.new(co, add.inputs[0]); K.new(cx.outputs[0], add.inputs[1]); tc = add.outputs[0]
    def noise(sc, det=4, ro=0.6, st=None, dist=0.0):
        v = tc
        if st: mp = nd('ShaderNodeMapping'); K.new(tc, mp.inputs['Vector']); mp.inputs['Scale'].default_value = st; v = mp.outputs[0]
        x = nd('ShaderNodeTexNoise'); K.new(v, x.inputs['Vector']); x.inputs['Scale'].default_value = sc; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = ro; x.inputs['Distortion'].default_value = dist; return x.outputs['Fac']
    geo = nd('ShaderNodeNewGeometry'); c = rgb(base); met = metal; rg = rough; height = None
    def bumpy(v, k):
        nonlocal height; x = ma('MULTIPLY', v, k); height = x if height is None else ma('ADD', height, x)
    if tarnish is not None: c = mix(c, rgb(tarnish), mr(noise(0.09, 5, 0.65, dist=0.8), 0.42, 0.66))
    if decal is not None:
        uv = nd('ShaderNodeUVMap', uv_map='decal'); im = nd('ShaderNodeTexImage', image=decal, interpolation='Linear', extension='CLIP'); K.new(uv.outputs['UV'], im.inputs['Vector']); c = mix(c, im.outputs['Color'], im.outputs['Alpha'])
    if mottle:
        c = mix(c, rgb(0x000000), mr(noise(0.05, 5, 0.66), 0.34, 0.74, 0.0, mottle)); c = mix(c, rgb(0xffffff), mr(noise(0.32, 3, 0.7), 0.5, 0.8, 0.0, mottle * 0.5))
    if stain: c = mix(c, rgb(stain_c), mr(noise(0.035, 6, 0.7, dist=1.2), 0.5, 0.74, 0.0, stain))
    if brush:
        st = {'x': (0.05, 1.6, 1.6), 'y': (1.6, 1.6, 0.05), 'd': (1.2, 1.2, 1.2)}[brush]; b = noise(1.0, 3, 0.7, st); c = mix(c, rgb(0x000000), mr(b, 0.35, 0.65, 0.22, 0.0)); bumpy(b, 0.25); rg = mr(b, 0.3, 0.7, rough - 0.08, rough + 0.12)
    if pebble:
        vo = nd('ShaderNodeTexVoronoi'); K.new(tc, vo.inputs['Vector']); vo.inputs['Scale'].default_value = pebble_s; bumpy(vo.outputs['Distance'], pebble); c = mix(c, rgb(0x000000), mr(vo.outputs['Distance'], 0.0, 0.5, 0.0, 0.10 * min(1, pebble)))
    if rib:
        ax, per, amt = rib; w = nd('ShaderNodeTexWave', wave_type='BANDS', bands_direction={'x': 'X', 'y': 'Z', 'z': 'Y'}[ax], wave_profile='SIN'); K.new(co, w.inputs['Vector']); w.inputs['Scale'].default_value = 0.6283 / per * 0.5; bumpy(w.outputs['Fac'], amt); c = mix(c, rgb(0x000000), mr(w.outputs['Fac'], 0.0, 0.8, 0.4 * min(1.0, amt), 0.0))
    if weave:
        for d in ('X', 'Z'): w = nd('ShaderNodeTexWave', wave_type='BANDS', bands_direction=d, wave_profile='SIN'); K.new(tc, w.inputs['Vector']); w.inputs['Scale'].default_value = 0.6283 / weave[0] * 0.5; bumpy(w.outputs['Fac'], weave[1]); c = mix(c, rgb(0x000000), mr(w.outputs['Fac'], 0.0, 0.7, 0.35, 0.0))
    if scratch:
        for st, sd in (((1.0, 1.0, 0.03), 0.9), ((0.04, 1.0, 1.0), 0.8), ((0.5, 1.0, 0.07), 1.1)):
            k = ma('MULTIPLY', mr(noise(sd, 2, 0.5, st, 0.5), 0.695, 0.725), mr(noise(0.05, 3), 0.42, 0.62, 0.0, scratch)); c = mix(c, rgb(under), k); met = ma('MAXIMUM', met, ma('MULTIPLY', k, under_metal))
    if streak: c = mix(c, rgb(grime_c), ma('MULTIPLY', mr(noise(0.30, 3, 0.6, (1, 1, 0.05)), 0.52, 0.72), streak))
    if wear or chips:
        k = 0.0
        if wear:
            bv = nd('ShaderNodeBevel', samples=4); bv.inputs['Radius'].default_value = wear_w; dt = nd('ShaderNodeVectorMath', operation='DOT_PRODUCT'); K.new(bv.outputs[0], dt.inputs[0]); K.new(geo.outputs['Normal'], dt.inputs[1])
            e = mr(dt.outputs['Value'], 0.80, 0.985, 1.0, 0.0); cv = mr(geo.outputs['Pointiness'], 0.47, 0.505, 0.0, 1.0); k = ma('MULTIPLY', ma('MULTIPLY', e, cv), mr(noise(0.22, 5, 0.75), 0.64 - wear * 0.42, 0.70 - wear * 0.42))
        if chips: k = ma('MAXIMUM', k, ma('MULTIPLY', mr(noise(0.11, 7, 0.75), 0.665, 0.675), min(1.0, chips)))
        c = mix(c, rgb(under), k); met = ma('MAXIMUM', met, ma('MULTIPLY', k, under_metal)); rg = ma('SUBTRACT', rg, ma('MULTIPLY', k, max(0.0, rough - 0.30))); bumpy(k, -0.35)
    if grime:
        a = nd('ShaderNodeAmbientOcclusion', samples=4, only_local=False); a.inputs['Distance'].default_value = ao
        k = ma('MULTIPLY', mr(a.outputs['AO'], 0.15, 0.92, 1.0, 0.0), mr(noise(0.16, 4), 0.25, 0.7, 0.55, 1.0)); k = ma('MULTIPLY', k, grime * 1.2, True); c = mix(c, rgb(grime_c), k); met = ma('MULTIPLY', met, ma('SUBTRACT', 1.0, ma('MULTIPLY', k, 0.7)))
    p = nd('ShaderNodeBsdfPrincipled'); K.new(c, p.inputs['Base Color']); put(p.inputs['Metallic'], met); put(p.inputs['Roughness'], rg); p.inputs['Specular IOR Level'].default_value = spec
    if coat: p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = 0.08
    if height is not None: bp = nd('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.9; bp.inputs['Distance'].default_value = 0.5; K.new(height, bp.inputs['Height']); K.new(bp.outputs[0], p.inputs['Normal'])
    if glow: K.new(c, p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = glow
    if alpha < 1: p.inputs['Alpha'].default_value = alpha
    o = nd('ShaderNodeOutputMaterial'); K.new(p.outputs[0], o.inputs['Surface']); return m

class _Kit:
    """the shared palette, made when first asked for"""
    D = dict(
        enamel=dict(base=0x848c8b, rough=0.36, wear=0.62, wear_w=1.2, chips=0.55, grime=0.75, ao=9.0, scratch=0.6, pebble=0.10, pebble_s=0.5, mottle=0.22, stain=0.30, streak=0.34, coat=0.15),
        pale=dict(base=0xb4b2a4, rough=0.38, wear=0.6, wear_w=1.2, chips=0.5, under=0x5c6062, grime=0.75, ao=9.0, grime_c=0x2a2218, scratch=0.5, pebble=0.08, mottle=0.18, stain=0.34, stain_c=0x6a5636, streak=0.34, coat=0.1),
        dark=dict(base=0x33383c, rough=0.40, wear=0.75, wear_w=1.1, chips=0.6, grime=0.6, scratch=0.6, pebble=0.16, pebble_s=0.6, mottle=0.22, stain=0.12),
        gun=dict(base=0x4a5056, metal=0.85, rough=0.38, wear=0.65, under=0xc4cacc, brush='x', grime=0.7, scratch=0.5, mottle=0.22, tarnish=0x363a3f),
        steel=dict(base=0xa8aeb0, metal=1.0, rough=0.30, wear=0.3, under=0xdfe4e4, brush='x', grime=0.65, scratch=0.3, mottle=0.10, tarnish=0x8c8f8c),
        steely=dict(base=0xa8aeb0, metal=1.0, rough=0.30, wear=0.3, under=0xdfe4e4, brush='y', grime=0.65, scratch=0.3, mottle=0.10, tarnish=0x8c8f8c),
        chrome=dict(base=0xd4d9da, metal=1.0, rough=0.14, grime=0.5, mottle=0.05, scratch=0.15),
        brass=dict(base=0xc39343, metal=1.0, rough=0.28, wear=0.5, under=0xf0d488, grime=0.7, grime_c=0x241505, mottle=0.12, tarnish=0x8f6526, scratch=0.25),
        copper=dict(base=0xb8683a, metal=1.0, rough=0.3, wear=0.4, under=0xf0b088, grime=0.7, grime_c=0x201008, mottle=0.12, tarnish=0x7e4326),
        rubber=dict(base=0x24252a, rough=0.72, grime=0.3, mottle=0.10, wear=0.25, under=0x55565a, under_metal=0.0, pebble=0.10, spec=0.35),
        bake=dict(base=0x1b1a1c, rough=0.22, grime=0.25, mottle=0.05, wear=0.35, under=0x57504a, under_metal=0.0, scratch=0.15, coat=0.4),
        bone=dict(base=0xc4bba2, rough=0.34, grime=0.6, grime_c=0x3a2c1c, mottle=0.06, wear=0.3, under=0xf2ecdc, under_metal=0.0, stain=0.16, stain_c=0x9a7a4a, coat=0.2),
        red=dict(base=0x9a1a14, rough=0.30, grime=0.5, mottle=0.08, wear=0.4, under=0xe08a76, under_metal=0.0, coat=0.35),
        paper=dict(base=0xb9ab8a, rough=0.9, grime=0.35, grime_c=0x4a3822, mottle=0.08, stain=0.22, stain_c=0x9a7c4c, spec=0.1),
        leather=dict(base=0x4a3020, rough=0.55, wear=0.7, wear_w=1.4, under=0x94663c, under_metal=0.0, grime=0.6, mottle=0.2, pebble=0.3, pebble_s=0.8, stain=0.2, stain_c=0x1c110a),
        web=dict(base=0x4c4f4a, rough=0.9, grime=0.5, mottle=0.12, weave=(2.0, 0.5), wear=0.3, under=0x80847c, under_metal=0.0, spec=0.1),
        crt=dict(base=0x0b1112, rough=0.10, grime=0.4, mottle=0.0, coat=1.0, spec=0.7),
        void=dict(base=0x08090a, rough=0.9, grime=0.0, mottle=0.0, spec=0.05),
    )
    def __getattr__(self, k):
        if k not in self.D: raise AttributeError(k)
        m = pm(k, **self.D[k]); setattr(self, k, m); return m
    def __call__(self, k, name=None, **kw): return pm(name or k + '_', **{**self.D[k], **kw})
KIT = _Kit()

# ------------------------------------------------------------------------------------------------ light and camera
def studio(samples=8, key=3.6, fill=0.55):
    sc = bpy.context.scene; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; sc.cycles.use_adaptive_sampling = False; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 3; sc.cycles.sample_clamp_indirect = 3.0
    sc.render.film_transparent = True; sc.render.dither_intensity = 0.0; sc.view_settings.view_transform = 'Standard'; sc.render.use_persistent_data = True; sc.cycles.pixel_filter_type = 'BOX' if hasattr(sc.cycles, 'pixel_filter_type') else 'GAUSSIAN'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; N = nt.nodes; K = nt.links; bg = N['Background']
    # what metal sees: a bright strip light high on the left, a second low on the right, dark between
    tc = N.new('ShaderNodeTexCoord'); sx = N.new('ShaderNodeSeparateXYZ'); K.new(tc.outputs['Generated'], sx.inputs[0])
    def band(axis, at, wd, k):
        a = N.new('ShaderNodeMath'); a.operation = 'SUBTRACT'; K.new(sx.outputs[axis], a.inputs[0]); a.inputs[1].default_value = at; b = N.new('ShaderNodeMath'); b.operation = 'ABSOLUTE'; K.new(a.outputs[0], b.inputs[0])
        r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; K.new(b.outputs[0], r.inputs['Value']); r.inputs['From Min'].default_value = wd * 0.4; r.inputs['From Max'].default_value = wd; r.inputs['To Min'].default_value = k; r.inputs['To Max'].default_value = 0; return r.outputs[0]
    s = None
    for q in (band(2, 0.62, 0.20, 1.9), band(0, -0.75, 0.16, 1.1), band(2, 0.05, 0.10, 0.5), band(2, -0.7, 0.4, 0.16)):
        if s is None: s = q
        else: x = N.new('ShaderNodeMath'); K.new(s, x.inputs[0]); K.new(q, x.inputs[1]); s = x.outputs[0]
    x = N.new('ShaderNodeMath'); K.new(s, x.inputs[0]); x.inputs[1].default_value = 0.34; m = N.new('ShaderNodeMath'); m.operation = 'MULTIPLY'; K.new(x.outputs[0], m.inputs[0]); m.inputs[1].default_value = fill * 1.5
    bg.inputs[0].default_value = (0.86, 0.93, 1.0, 1); K.new(m.outputs[0], bg.inputs[1])
    def sun(d, e, c, a):
        l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.color = c; l.angle = a; o = link(bpy.data.objects.new('l', l)); o.rotation_euler = (-Vector((d[0], -d[2], d[1]))).to_track_quat('-Z', 'Y').to_euler(); return o
    sun((-0.62, 0.78, 0.86), key, (1.0, 0.945, 0.85), 0.05); sun((0.9, 0.15, 0.5), key * 0.12, (0.66, 0.80, 1.0), 0.4)

def camera(w, h, ss=3, cx=0.0, cy=0.0, el=None):
    """w x h pixels of the page round (cx, cy)"""
    e = EL if el is None else el; sc = bpy.context.scene; cam = sc.camera
    if cam is None: cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.clip_end = 4000; cam.data.clip_start = 1; r = sc.render; r.resolution_x = w * ss; r.resolution_y = h * ss; r.resolution_percentage = 100
    r.pixel_aspect_x = 1 / math.cos(e); r.pixel_aspect_y = 1.0
    # ortho_scale is the width in units of the longer side as the film sees it
    A = w * r.pixel_aspect_x; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = w
    d = 1200; cam.location = V(cx, cy + math.sin(e) * d, math.cos(e) * d); cam.rotation_euler = (math.pi / 2 - e, 0, 0); return cam

_tmp = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'plate_%d.png' % os.getpid())
def _render(depth='8'):
    sc = bpy.context.scene; f = sc.render.image_settings; f.file_format = 'PNG'; f.color_mode = 'RGBA'; f.color_depth = depth; sc.render.filepath = _tmp; bpy.ops.render.render(write_still=True)
    im = Image.open(_tmp); return np.asarray(im.convert('RGBA'), np.float32) / 255

_idm = [None]
def _id_mat():
    if _idm[0]: return _idm[0]
    m = bpy.data.materials.new('id_'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; K = nt.links
    for x in list(N): N.remove(x)
    oi = N.new('ShaderNodeObjectInfo'); wn = N.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '1D'; K.new(oi.outputs['Object Index'], wn.inputs['W']); sp = N.new('ShaderNodeSeparateColor'); K.new(wn.outputs['Color'], sp.inputs[0])
    cd = N.new('ShaderNodeCameraData'); mr = N.new('ShaderNodeMapRange'); K.new(cd.outputs['View Z Depth'], mr.inputs['Value']); mr.inputs['From Min'].default_value = 1060; mr.inputs['From Max'].default_value = 1260
    cb = N.new('ShaderNodeCombineColor'); K.new(sp.outputs[0], cb.inputs[0]); K.new(sp.outputs[1], cb.inputs[1]); K.new(mr.outputs[0], cb.inputs[2]); e = N.new('ShaderNodeEmission'); K.new(cb.outputs[0], e.inputs[0]); o = N.new('ShaderNodeOutputMaterial'); K.new(e.outputs[0], o.inputs[0]); _idm[0] = m; return m
def ids(w, h):
    """which thing each pixel shows and how deep it lies: for the lines between things"""
    sc = bpy.context.scene; vl = bpy.context.view_layer; r = sc.render; dn = sc.cycles.use_denoising; sc.cycles.use_denoising = False; keep = (sc.cycles.samples, r.resolution_x, r.resolution_y, sc.view_settings.view_transform)
    vl.material_override = _id_mat(); sc.cycles.samples = 1; r.resolution_x = w; r.resolution_y = h; sc.view_settings.view_transform = 'Raw'; bg = sc.world.node_tree.nodes['Background']
    a = _render(); vl.material_override = None; sc.cycles.samples, r.resolution_x, r.resolution_y, sc.view_settings.view_transform = keep; sc.cycles.use_denoising = dn; return a

# ------------------------------------------------------------------------------------------------ the pixel pass
def shrink(a, w, h):
    H, W = a.shape[:2]; ss = H // h; al = a[..., 3:]; b = np.concatenate([a[..., :3] * al, al], -1).reshape(h, ss, w, ss, 4).mean((1, 3)); out = b.copy(); out[..., :3] = b[..., :3] / np.maximum(1e-6, b[..., 3:]); return out
B4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16 - 0.5
W3 = np.array([0.95, 1.15, 0.8], np.float32)
def palette(X, n, seed=3):
    """most of it shared out by how much of the picture a colour fills, the rest to the few bright things on it"""
    rs = np.random.RandomState(seed); X = np.clip(X, 0, 1); sub = X[rs.choice(len(X), min(60000, len(X)), replace=False)]; n1 = max(6, int(n * 0.62)); side = int(math.sqrt(len(sub))); im = Image.fromarray((sub[:side * side].reshape(side, side, 3) * 255 + 0.5).astype(np.uint8), 'RGB').quantize(n1, method=Image.Quantize.MEDIANCUT, kmeans=3)
    A = np.array(im.getpalette()[:n1 * 3], np.float32).reshape(-1, 3) / 255; Q = sub[:9000]; far = np.sqrt((((Q[:, None] - A[None]) * W3) ** 2).sum(-1).min(1)); pick = Q[far > 0.03]
    if len(pick) > 40: A = np.concatenate([A, _bk._kmeans(pick * W3, min(n - n1, len(pick) // 8 + 1), 10) / W3])
    return A.astype(np.float32)
def snap(rgb, mask, P, dither=0.035):
    h, w = mask.shape; d = np.tile(B4, (h // 4 + 1, w // 4 + 1))[:h, :w, None] * dither; X = (rgb + d)[mask] * W3; Q = P * W3; o = np.zeros_like(rgb)
    lab = np.concatenate([np.argmin(((X[i:i + 16000, None] - Q[None]) ** 2).sum(-1), 1) for i in range(0, len(X), 16000)]) if len(X) else np.zeros(0, int); o[mask] = P[lab]; return o
def tone(a, mask, sharp=0.8, contrast=1.16, sat=1.16, lift=0.012, line=None):
    """crisp and full: detail up, contrast up, dark lines between things"""
    rgb = a[..., :3]; b = np.stack([_bk._blur(rgb[..., c], mask, 1) for c in range(3)], -1); rgb = rgb + (rgb - b) * sharp
    b2 = np.stack([_bk._blur(rgb[..., c], mask, 4) for c in range(3)], -1); rgb = rgb + (rgb - b2) * 0.22
    rgb = (rgb - 0.42) * contrast + 0.42 + lift; g = rgb @ np.array([0.3, 0.59, 0.11]); rgb = g[..., None] + (rgb - g[..., None]) * sat
    return np.clip(rgb, 0, 1).astype(np.float32)
def lines(idp, amt=0.62, gap=0.012):
    """a multiplier: dark where one thing ends in front of another, on the one behind"""
    I = idp[..., 0] * 7.13 + idp[..., 1] * 3.77; Z = idp[..., 2]; A = idp[..., 3] > 0.5; k = np.ones(I.shape, np.float32)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        J = np.roll(I, (dy, dx), (0, 1)); Q = np.roll(Z, (dy, dx), (0, 1)); B = np.roll(A, (dy, dx), (0, 1)); m = A & B & (np.abs(I - J) > 0.05) & (Z > Q - 1e-4); k[m & (Z - Q > gap)] = amt * 0.45; k[m & (Z - Q <= gap)] = np.minimum(k[m & (Z - Q <= gap)], amt)
    return k[..., None]

# ------------------------------------------------------------------------------------------------ pictures
GROUND = 0x7c8280
class Plates:
    def __init__(self, ss=3): self.ss = ss; self.items = []; self.t = []
    def _shoot(self, w, h, cx=0.0, cy=0.0): camera(w, h, self.ss, cx, cy); a = shrink(_render(), w, h); return a, ids(w, h)
    def plate(self, name, w, h, colors=72, dither=0.03, cx=0.0, cy=0.0, **kw):
        a, d = self._shoot(w, h, cx, cy); mask = np.ones((h, w), bool); rgb = tone(a, mask, **kw) * lines(d); P = palette(rgb.reshape(-1, 3), colors); out = np.ones((h, w, 4), np.float32); out[..., :3] = snap(rgb, mask, P, dither)
        self.items.append((name, 1, w / 2, h / 2, out)); print('[plate]', name, w, h, flush=True); return out
    def sprite(self, name, w, h, **kw): return self.frames(name, w, h, 1, None, **kw)
    def frames(self, name, w, h, n, pose, colors=28, shadow=(2, 3), dense=0.5, dither=0.03, outline=True, cx=0.0, cy=0.0, cut=0.5, tk=None):
        """n poses of what is in the scene: pose(i) moves it. The anchor is the page's (cx, cy)"""
        F = []; D = []
        for i in range(n):
            if pose: pose(i); bpy.context.view_layer.update()
            a, d = self._shoot(w, h, cx, cy); m = a[..., 3] > cut; F.append((tone(a, m, **(tk or {})) * lines(d), m))
        P = palette(np.concatenate([r[m] for r, m in F]), colors); p = 3; sh = shadow or (0, 0); W = w + p * 2 + sh[0]; H = h + p * 2 + sh[1]; out = np.zeros((H, W * n, 4), np.float32); yy, xx = np.mgrid[0:H, 0:W]
        for i, (r, m) in enumerate(F):
            o = np.zeros((H, W, 4), np.float32); M = np.zeros((H, W), bool); M[p:p + h, p:p + w] = m; o[p:p + h, p:p + w, :3] = snap(r, m, P, dither); o[M, 3] = 1
            ol = np.zeros_like(M)
            if outline: ol = ~M & (np.roll(M, 1, 0) | np.roll(M, -1, 0) | np.roll(M, 1, 1) | np.roll(M, -1, 1)); o[ol] = (*OUTL, 1)
            if shadow:
                S = np.zeros_like(M); T_ = M | ol
                for q in range(1, max(sh) + 1): S |= np.roll(T_, (min(q, sh[1]), min(q, sh[0])), (0, 1))
                S &= ~T_; o[S & ((xx + yy) % 2 == 0)] = (*OUTL, 1) if dense >= 0.5 else (*OUTL, 0.5)
            out[:, i * W:(i + 1) * W] = o
        self.items.append((name, n, w / 2 + p, h / 2 + p, out)); print('[sprite]', name, w, h, 'x', n, flush=True); return out
    def save(self, name, width=1024):
        """pack in shelves; the json holds [x, y, w, h, frames, anchor x, anchor y] by name. PLATE_CACHE: a folder that
        keeps every picture, so that a run of a few (ONLY=...) still writes the whole sheet"""
        cd = os.environ.get('PLATE_CACHE')
        if cd:
            cd = os.path.join(cd, name); os.makedirs(cd, exist_ok=True); have = {q[0] for q in self.items}
            for q in self.items: np.savez_compressed(os.path.join(cd, q[0] + '.npz'), a=np.array(q[1:4], float), im=(np.clip(q[4], 0, 1) * 255 + 0.5).astype(np.uint8))
            for f in sorted(os.listdir(cd)):
                if f.endswith('.npz') and f[:-4] not in have: z = np.load(os.path.join(cd, f)); self.items.append((f[:-4], int(z['a'][0]), z['a'][1], z['a'][2], z['im'].astype(np.float32) / 255))
        rows = []; it = sorted(self.items, key=lambda q: -q[4].shape[0]); W = max(width, max(q[4].shape[1] for q in it)); x = y = sh = 0; at = {}
        for q in it:
            h, w = q[4].shape[:2]
            if x + w > W: x = 0; y += sh; sh = 0
            at[q[0]] = (x, y); x += w; sh = max(sh, h)
        A = np.zeros((y + sh, W, 4), np.float32); J = {}
        for (k, n, ax, ay, im) in it:
            x, y = at[k]; h, w = im.shape[:2]; A[y:y + h, x:x + w] = im; J[k] = [x, y, w // n, h, n, round(ax, 1), round(ay, 1)]
        out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'art', 'ui'); os.makedirs(out, exist_ok=True)
        im = Image.fromarray((np.clip(A, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA'); im.save(os.path.join(out, name + '.png'), optimize=True); json.dump(J, open(os.path.join(out, name + '.json'), 'w'), separators=(',', ':')); print('[atlas]', name, im.size, len(J), flush=True)

def clear():
    """empty the scene of things (lights and camera stay)"""
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH': bpy.data.objects.remove(o, do_unlink=True)
def num(*obs, i=None):
    """these are one thing: no line is drawn between them"""
    k = i if i is not None else nid()
    for o in obs:
        if o is not None: o.pass_index = k
    return obs[0] if len(obs) == 1 else obs

# ------------------------------------------------------------------------------------------------ the system's own pieces
FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'fonts')
def scr(x, y, z=0, r=2.6, m=None, a=None):
    o = screw('scr', 0, 0, 0, r, m or KIT.steel, a if a is not None else (x * 1.7 + y * 0.9) % 3.1); xform(o, T(x, y, z)); return num(o)
def corners(w, h, cx=0, cy=0, z=0, r=2.4, m=None): return [scr(cx + sx * w / 2, cy + sy * h / 2, z, r, m) for sx in (-1, 1) for sy in (-1, 1)]
def pl(pts, z0, z1, m, bevel=0.6, holes=(), i=None, segs=2): return num(slab('pl', pts, z0, z1, m, bevel, holes, segs), i=i)
def cyl(x, y, z, prof, m, segs=36, bevel=0.0, i=None): return num(turn('cy', prof, m, segs, T(x, y, z), 0.6, bevel), i=i)
def frame(w, h, c, t, x, y, z0, z1, m, bevel=0.8, i=None): return pl(chamfer(w, h, c, x, y), z0, z1, m, bevel, [(chamfer(w - t * 2, h - t * 2, max(0.5, c - t * 0.6), x, y), None)], i)
def ink(x0, y0, x1, y1, w, z, m, i): 
    """a printed or engraved stroke"""
    d = math.hypot(x1 - x0, y1 - y0); o = slab('ink', rect(d, w), 0, 0.12, m); xform(o, M(T((x0 + x1) / 2, (y0 + y1) / 2, z), RZ(math.atan2(y1 - y0, x1 - x0)))); return num(o, i=i)
def ticks(x, y, r0, r1, a0, a1, n, z, m, i, w=0.9, big=0):
    for k in range(n):
        a = a0 + (a1 - a0) * k / max(1, n - 1); q = r1 + (1.6 if big and k % big == 0 else 0); ink(x + math.sin(a) * r0, y + math.cos(a) * r0, x + math.sin(a) * q, y + math.cos(a) * q, w, z, m, i)
def vent(x, y, w, h, n, z, m, i=None):
    """louvres: slots with a lip over each"""
    k = i if i is not None else nid(); s = h / n
    for j in range(n):
        yy = y - h / 2 + s * (j + 0.5); num(slab('vs', chamfer(w, s * 0.62, s * 0.3, x, yy), z - 0.2, z + 0.12, KIT.void), i=k); o = slab('vl', chamfer(w + 1, s * 0.34, s * 0.12, x, yy + s * 0.36), z, z + s * 0.42, m, 0.5); num(o)
def grille(x, y, r, z, m, step=5.0):
    k = nid()
    for a in np.arange(-r, r + 0.1, step):
        for b in np.arange(-r, r + 0.1, step):
            if math.hypot(a + (step / 2 if int(round((b + r) / step)) % 2 else 0), b) < r: num(turn('gh', [(0, 0), (step * 0.32, 0), (step * 0.32, 0.12), (0, 0.12)], KIT.void, 10, T(x + a + (step / 2 if int(round((b + r) / step)) % 2 else 0), y + b, z)), i=k)
def picture(w, h, draw, k=4, bg=(216, 205, 176)):
    """a printed label: draw(d, s) with a PIL draw at k dots a pixel"""
    from PIL import ImageDraw
    im = Image.new('RGBA', (int(w * k), int(h * k)), (*bg, 255)); draw(ImageDraw.Draw(im), k); a = np.asarray(im, np.float32)[::-1] / 255; b = bpy.data.images.new('pic', im.size[0], im.size[1], alpha=True); b.colorspace_settings.name = 'sRGB'; b.pixels.foreach_set(a.ravel()); b.pack(); return b
def font(size, name='alagard.ttf'):
    from PIL import ImageFont
    return ImageFont.truetype(os.path.join(FONTS, name), size)
def label(x, y, w, h, z, im, m='paper', t=0.35, rot=0.0, i=None, **kw):
    mt = KIT(m, 'lab_%d' % nid(), decal=im, **kw); o = slab('lab', rect(w, h), 0, t, mt, 0.1); uv = o.data.uv_layers.new(name='decal'); me = o.data
    for l in me.loops: v = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (v.x / w + 0.5, v.z / h + 0.5)
    xform(o, M(T(x, y, z), RZ(rot))); return num(o, i=i)
def tag(x, y, w, h, z, rows, i=None, seed=1, bar=True):
    """an inventory tag: a bar code and lines of print"""
    rs = np.random.RandomState(seed)
    def d(D, k):
        D.rectangle([k, k, w * k - k, h * k - k], outline=(60, 46, 34)); yy = 2.4
        if bar:
            xx = 3.0
            while xx < w - 4: q = rs.choice([0.5, 1.0, 1.5]); D.rectangle([xx * k, 2.6 * k, (xx + q) * k, h * 0.5 * k], fill=(34, 28, 24)); xx += q + rs.choice([0.6, 1.1])
            yy = h * 0.5 + 1.6
        while yy < h - 2.5: ln = rs.uniform(0.5, 0.92) * (w - 6); D.rectangle([3 * k, yy * k, (3 + ln) * k, (yy + 0.8) * k], fill=(84, 68, 52)); yy += 2.2
    return label(x, y, w, h, z, picture(w, h, d), i=i)
def lamac(x, y, w, h, z, i=None):
    """a black engraved name plate on two pins; the page writes the word on it"""
    k = i if i is not None else nid(); pl(chamfer(w, h, 1.2, x, y), z, z + 1.1, KIT.bake, 0.4, i=k); ink(x - w / 2 + 1.6, y + h / 2 - 1.3, x + w / 2 - 1.6, y + h / 2 - 1.3, 0.35, z + 1.05, KIT.rubber, k); return k
def window(x, y, w, h, z, m=None):
    """a little black glass in its frame: a value is lit in it"""
    frame(w + 5, h + 5, 2, 2.5, x, y, z, z + 2.2, m or KIT.gun, 0.6); num(slab('wg', rect(w + 1, h + 1, x, y), z - 0.4, z + 0.3, KIT.crt))
def handle(x, y, h, z, m=None, d=13, r=3.0):
    """a U handle bolted through"""
    m = m or KIT.chrome; t = tube('hd', [(x, y - h / 2, z), (x, y - h / 2 + 1, z + d * 0.7), (x, y - h / 2 + 7, z + d), (x, y + h / 2 - 7, z + d), (x, y + h / 2 - 1, z + d * 0.7), (x, y + h / 2, z)], r, m, 44, 12); num(t)
    for s in (-1, 1): cyl(x, y + s * h / 2, z, [(0, 0), (r * 2.0, 0), (r * 2.0, 1.4), (r * 1.4, 2.6), (0, 2.6)], KIT.steel, 24)
def cable(pts, r, m, clamps=()):
    num(tube('cb', pts, r, m, 80, 10))
    for (x, y, z, a) in clamps: o = slab('cl', rect(r * 3.4, r * 1.6), 0, r * 1.9, KIT.steel, 0.5); xform(o, M(T(x, y, z), RZ(a))); num(o)

# ------------------------------------------------------------------------------------------------ the same look on a model
def _look(w, h, ss, u, v, e, k):
    """square pixels, k to a unit, round the point (u, v) of the picture seen from e above the front"""
    sc = bpy.context.scene; cam = sc.camera
    if cam is None: cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.clip_end = 4000; cam.data.clip_start = 1; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = w / k; r = sc.render; r.resolution_x = w * ss; r.resolution_y = h * ss; r.resolution_percentage = 100; r.pixel_aspect_x = r.pixel_aspect_y = 1.0
    d = 1200; c, s = math.cos(e), math.sin(e); cam.location = V(u, v * c + d * s, -v * s + d * c); cam.rotation_euler = (math.pi / 2 - e, 0, 0)
def project(name, groups, e=0.22, k=2.5, ss=3, colors=64, width=1024, scale=0.001, dither=0.03, dark=(0.075, 0.078, 0.084), tk=None):
    """a model that is looked at from the front: every part wears the picture of itself seen from there, so on the screen it
    is as crisp and as richly lit as the flat pages. groups: (part, objects, pivot, colours or None); what turns away is dark"""
    c, s = math.cos(e), math.sin(e); every = [o for g in groups for o in g[1]]; pics = []
    for o in every: o.visible_camera = False
    for g in groups:
        P = np.concatenate([get_co(o) for o in g[1]]); u = P[:, 0]; v = P[:, 1] * c - P[:, 2] * s; w = int(math.ceil((u.max() - u.min()) * k)) + 6; h = int(math.ceil((v.max() - v.min()) * k)) + 6; cu, cv = (u.max() + u.min()) / 2, (v.max() + v.min()) / 2
        for o in g[1]: o.visible_camera = True
        _look(w, h, ss, cu, cv, e, k); a = shrink(_render(), w, h); d = ids(w, h); m = a[..., 3] > 0.35
        for o in g[1]: o.visible_camera = False
        rgb = tone(a, m, **(tk or {})) * lines(d); pal = palette(rgb[m], (g[3] if len(g) > 3 and g[3] else colors)); q = snap(rgb, m, pal, dither); q = _bk._dilate(q, m, 6); q[~_bk_grow(m, 6)] = dark; pics.append((w, h, cu, cv, q)); print('[project]', name, g[0], w, h, flush=True)
    W = max(width, max(p[0] for p in pics) + 8); order = sorted(range(len(pics)), key=lambda i: -pics[i][1]); x = 8; y = 0; sh = 0; at = {}
    for i in order:
        w, h = pics[i][:2]
        if x + w > W: x = 0; y += sh; sh = 0
        at[i] = (x, y); x += w; sh = max(sh, h)
    H = int(math.ceil((y + sh) / 4) * 4); W = int(math.ceil(W / 4) * 4); A = np.ones((H, W, 4), np.float32); A[..., :3] = dark
    for i, p in enumerate(pics): A[at[i][1]:at[i][1] + p[1], at[i][0]:at[i][0] + p[0], :3] = p[4]
    im = bpy.data.images.new(name + '_px', W, H, alpha=False); im.colorspace_settings.name = 'sRGB'; im.pixels.foreach_set(A[::-1].ravel()); im.pack()
    mt = bpy.data.materials.new(name + '_baked'); mt.use_nodes = True; tn = mt.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = im; tn.interpolation = 'Closest'; mt.node_tree.links.new(tn.outputs['Color'], next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color']); out = []
    for i, g in enumerate(groups):
        o = join(g[1], g[0]) if len(g[1]) > 1 else g[1][0]; o.name = o.data.name = g[0]; w, h, cu, cv, _ = pics[i]; ax, ay = at[i]; me = o.data
        for l in list(me.uv_layers): me.uv_layers.remove(l)
        uv = me.uv_layers.new(name='UVMap'); G = get_co(o); fu = (G[:, 0] - cu) * k + w / 2; fv = h / 2 - ((G[:, 1] * c - G[:, 2] * s) - cv) * k
        for p in me.polygons:
            nx, ny, nz = p.normal.x, p.normal.z, -p.normal.y; face = ny * s + nz * c
            for li in p.loop_indices: j = me.loops[li].vertex_index; uv.data[li].uv = ((ax + fu[j]) / W, 1 - (ay + fv[j]) / H) if face > 0.03 else (3.0 / W, 1 - 3.0 / H)
        me.materials.clear(); me.materials.append(mt); px, py, pz = g[2] if len(g) > 2 and g[2] else (0, 0, 0); set_co(o, (G - [px, py, pz]) * scale); o.visible_camera = True; out.append(o)
    A[:8, :8, :3] = dark; export(out, W); print('[project] %s: %d x %d, %d tris' % (name, W, H, sum(tris(o) for o in out)), flush=True)
def _bk_grow(m, r):
    g = m.copy()
    for _ in range(r): g = g | np.roll(g, 1, 0) | np.roll(g, -1, 0) | np.roll(g, 1, 1) | np.roll(g, -1, 1)
    return g
