# THINGS NO LIBRARY HAS for the skill tree's scenes (round 44): a hung side of beef, a ham, a cut rib, a sandbag, the
# sentry, a cot, a heavy bag, a growing tower, the two presses. Each is modelled dense (surfaces laid out and pushed about
# by noise, hard parts bevelled), painted by its own shader, and then goes through node.py like any other source: thinned,
# unwrapped, baked to one small palette picture. `src: 'made:<name>'` in the job; metres, z up, front towards -y.
import bpy, bmesh, math
import numpy as np
from mathutils import Matrix, Vector

PI = math.pi
# ------------------------------------------------------------------ noise, laid over whole arrays
def _h(i, j, k, s): n = np.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 19.19) * 43758.5453; return n - np.floor(n)
def noise(P, f=1.0, s=0, oct=3):
    out, a, tot = np.zeros(P.shape[:-1]), 1.0, 0.0
    for o in range(oct):
        Q = P * f * 2 ** o + 17.3 * o; I = np.floor(Q); F = Q - I; F = F * F * (3 - 2 * F); v = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1): v = v + _h(I[..., 0] + dx, I[..., 1] + dy, I[..., 2] + dz, s) * (F[..., 0] if dx else 1 - F[..., 0]) * (F[..., 1] if dy else 1 - F[..., 1]) * (F[..., 2] if dz else 1 - F[..., 2])
        out += v * a; tot += a; a *= 0.5
    return out / tot * 2 - 1
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: np.asarray(a) * (1 - t[..., None]) + np.asarray(b) * t[..., None]
def curve(u, pts):
    """a smooth line through (u, value) pairs"""
    x, y = np.array([p[0] for p in pts]), np.array([p[1] for p in pts]); m = np.gradient(y, x); i = np.clip(np.searchsorted(x, u) - 1, 0, len(x) - 2); h = x[i + 1] - x[i]; t = np.clip((u - x[i]) / h, 0, 1)
    return (2 * t ** 3 - 3 * t ** 2 + 1) * y[i] + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (-2 * t ** 3 + 3 * t ** 2) * y[i + 1] + (t ** 3 - t ** 2) * h * m[i + 1]

# ------------------------------------------------------------------ surfaces
def skin(name='skin', rough=0.6, metal=0.0, grain=0.0, scale=60.0):
    """what is painted on the vertices, with a fine grain pressed in"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; c = nt.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; nt.links.new(c.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if grain: n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; p = nt.nodes.new('ShaderNodeBump'); p.inputs['Strength'].default_value = grain; p.inputs['Distance'].default_value = 0.01; nt.links.new(n.outputs[0], p.inputs['Height']); nt.links.new(p.outputs[0], b.inputs['Normal'])
    return m
def paint(rgb, under=(0.16, 0.13, 0.11), chip=0.12, rough=0.5, metal=0.0, scale=9.0, var=0.25):
    """a coat of paint: mottled, chipped through in places"""
    m = bpy.data.materials.new('paint'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; L = nt.links.new; co = nt.nodes.new('ShaderNodeTexCoord')
    n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = scale * 0.5; n1.inputs['Detail'].default_value = 5; L(co.outputs['Object'], n1.inputs['Vector']); r1 = nt.nodes.new('ShaderNodeValToRGB'); r1.color_ramp.elements[0].position = 0.3; r1.color_ramp.elements[1].position = 0.7
    lo, hi = [max(0, c * (1 - var)) for c in rgb], [min(1, c * (1 + var)) for c in rgb]; r1.color_ramp.elements[0].color = (*lo, 1); r1.color_ramp.elements[1].color = (*hi, 1); L(n1.outputs[0], r1.inputs[0])
    n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = scale * 2.2; n2.inputs['Detail'].default_value = 6; L(co.outputs['Object'], n2.inputs['Vector']); r2 = nt.nodes.new('ShaderNodeValToRGB'); r2.color_ramp.interpolation = 'CONSTANT'; e = r2.color_ramp.elements; e[0].color = (1, 1, 1, 1); e[1].position = 0.28 + chip; e[1].color = (0, 0, 0, 1); L(n2.outputs[0], r2.inputs[0])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*rgb, 1); mx.inputs[7].default_value = (*under, 1); L(r2.outputs[0], mx.inputs[0]); L(r1.outputs[0], mx.inputs[6]); L(mx.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    p = nt.nodes.new('ShaderNodeBump'); p.inputs['Strength'].default_value = 0.25; p.inputs['Distance'].default_value = 0.004; L(n2.outputs[0], p.inputs['Height']); L(p.outputs[0], b.inputs['Normal']); return m
def stripes(a=(0.75, 0.5, 0.05), b_=(0.03, 0.03, 0.03), f=14.0):
    m = bpy.data.materials.new('hazard'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; L = nt.links.new; co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0.785, 0); w = nt.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = f; w.inputs['Distortion'].default_value = 0.0; w.bands_direction = 'X'; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; r.color_ramp.elements[1].position = 0.5; r.color_ramp.elements[0].color = (*a, 1); r.color_ramp.elements[1].color = (*b_, 1)
    L(co.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], w.inputs['Vector']); L(w.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs['Base Color']); return m

# ------------------------------------------------------------------ bodies
OBJ = []
def put(o, m, loc=(0, 0, 0), rot=(0, 0, 0)):
    o.data.materials.append(m); o.data.transform(Matrix.Translation(loc) @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')); OBJ.append(o); return o
def link(me, name='o'): o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def sheet(P, C, m, loop=True, caps=True, rot=(0, 0, 0), loc=(0, 0, 0)):
    """a grid of points [along, round], each with its colour"""
    nu, nv = P.shape[:2]; F = [(i * nv + j, i * nv + (j + 1) % nv, (i + 1) * nv + (j + 1) % nv, (i + 1) * nv + j) for i in range(nu - 1) for j in range(nv if loop else nv - 1)]
    if caps and loop: F += [tuple(range(nv))[::-1], tuple((nu - 1) * nv + j for j in range(nv))]
    me = bpy.data.meshes.new('s'); me.from_pydata(P.reshape(-1, 3).tolist(), [], F); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([np.clip(C, 0, 1).reshape(-1, 3), np.ones((nu * nv, 1))], 1).astype(np.float32).ravel())
    for p in me.polygons: p.use_smooth = True
    o = link(me); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return put(o, m, loc, rot)
def bev(me, w, seg=3):
    bm = bmesh.new(); bm.from_mesh(me); es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.6]; bmesh.ops.bevel(bm, geom=es, offset=w, segments=seg, profile=0.6, affect='EDGES', clamp_overlap=True); bm.to_mesh(me); bm.free()
def box(s, m, loc=(0, 0, 0), rot=(0, 0, 0), b=0.01, taper=None):
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    if taper:
        for v in bm.verts:
            if v.co.z > 0: v.co.x *= taper[0]; v.co.y *= taper[1]
    bm.to_mesh(me); bm.free(); bev(me, b); return put(link(me), m, loc, rot)
def lathe(pr, m, loc=(0, 0, 0), rot=(0, 0, 0), n=40):
    P = np.array([[(r * math.cos(a), r * math.sin(a), z) for a in np.linspace(0, 2 * PI, n, endpoint=False)] for r, z in pr]); me = bpy.data.meshes.new('l'); nu = len(pr); F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(nu - 1) for j in range(n)] + [tuple(range(n))[::-1], tuple((nu - 1) * n + j for j in range(n))]
    me.from_pydata(P.reshape(-1, 3).tolist(), [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return put(link(me), m, loc, rot)
def rod(r, h, m, loc=(0, 0, 0), rot=(0, 0, 0), b=0.004, n=32): return lathe([(1e-5, -h / 2), (r - b, -h / 2), (r, -h / 2 + b), (r, h / 2 - b), (r - b, h / 2), (1e-5, h / 2)], m, loc, rot, n)
def hose(pts, r, m, res=10, cyc=False):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; c.resolution_u = res; sp = c.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1); sp.use_cyclic_u = cyc
    for q, p in zip(sp.bezier_points, pts): q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
    c.use_fill_caps = True; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    for p in me.polygons: p.use_smooth = True
    me.materials.clear(); return put(link(me), m)
def bolts(ps, r, m, rot=(0, 0, 0)):
    for p in ps: lathe([(1e-5, -r * 0.3), (r, -r * 0.3), (r, r * 0.45), (r * 0.8, r * 0.7), (1e-5, r * 0.7)], m, p, rot, 6)

STEEL = lambda: paint((0.42, 0.44, 0.45), (0.2, 0.12, 0.07), 0.08, 0.35, 0.6)
DARK = lambda: paint((0.10, 0.11, 0.12), (0.3, 0.3, 0.3), 0.06, 0.45, 0.4)
RUBBER = lambda: paint((0.035, 0.035, 0.04), (0.07, 0.07, 0.07), 0.05, 0.8)
CHROME = lambda: paint((0.62, 0.64, 0.66), (0.4, 0.38, 0.34), 0.05, 0.2, 0.9)

# ------------------------------------------------------------------ meat
def beef():
    """half a carcass on a hook, hung by the hind leg: fat and red outside, the ribs and the sawn spine inside (front)"""
    nu, nv = 300, 160; U, A = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 2 * PI, nv, endpoint=False), indexing='ij'); H = 1.62
    W = curve(U, [(0, .028), (.05, .044), (.10, .036), (.17, .085), (.26, .165), (.34, .182), (.43, .142), (.52, .150), (.64, .215), (.76, .232), (.85, .195), (.92, .13), (.97, .10), (1, .05)]); D = curve(U, [(0, .026), (.05, .038), (.10, .034), (.17, .08), (.26, .145), (.34, .15), (.43, .10), (.52, .092), (.64, .115), (.76, .125), (.85, .115), (.92, .095), (.97, .08), (1, .04)])
    X0 = curve(U, [(0, .03), (.10, .03), (.26, .0), (.43, .035), (.64, -.005), (.8, -.015), (.92, .05), (1, .07)]); c, s = np.cos(A), np.sin(A); sq = 0.82; x = np.sign(c) * np.abs(c) ** sq; y = np.sign(s) * np.abs(s) ** sq; front = y < 0
    cav = ss(.40, .52, U) * (1 - ss(.80, .88, U)); inner = np.where(front, 1 - np.abs(x) ** 4, 0); Y = y * np.where(front, 0.62, 1.0); rib = np.sin((U * H * 1.0 + x * 0.045) * 2 * PI / 0.062) * 0.5 + 0.5
    W = W * 1.14; P = np.stack([X0 + x * W, Y * D + inner * cav * (D * 0.80), H * (1 - U)], -1); n1, n2, n3 = noise(P, 5, 1), noise(P, 14, 2), noise(P * [1, 1, .35], 30, 3)
    P[..., 1] -= inner * cav * rib * 0.016; push = 0.016 * n1 + 0.006 * n2; P[..., 0] += push * c; P[..., 1] += push * s
    # a shank of the foreleg, folded down over the chest
    fat, red, deep, bone, pink = (.83, .68, .48), (.50, .055, .045), (.24, .018, .022), (.86, .74, .58), (.70, .27, .21)
    f = ss(-.22, .28, n1 * .75 + n3 * .55 + (U - .45) * .35 - ss(.14, .22, U) * (1 - ss(.33, .43, U)) * .28 - ss(.8, .88, U) * .35); C = mix(red, fat, f); C = mix(C, deep, ss(.25, .6, -n2 + n3 * .5) * (1 - f) * .75)
    I = mix(deep, pink, ss(.35, .75, rib + n3 * .25)); I = mix(I, bone, ss(.72, .95, rib + n2 * .1) * .85); C = np.where((front & (inner > .3))[..., None], mix(C, I, cav * ss(.3, .55, inner)), C)
    # the cut edge down one side: fat, then the spine sawn through
    edge = front & (x > .70) & (U > .36) & (U < .95); v = np.sin(U * H * 2 * PI / 0.05) * 0.5 + 0.5; C = np.where(edge[..., None], mix(bone, red, ss(.55, .85, v)), C); C = np.where(((x < -.78) & front & (U > .4))[..., None], mix(C, fat, np.full_like(U, .75)), C); C = np.where((U < .12)[..., None], mix(bone, red, ss(-.1, .5, n2)), C)
    sheet(P, C, skin('meat', .42, 0, .35, 90)); k = CHROME(); hose([(0.03, 0, H + .17), (0.03, 0, H + .05), (.075, 0, H - .03), (.035, 0, H - .09), (-.01, 0, H - .05)], .011, k); hose([(0.03, 0, H + .16), (.05, 0, H + .22), (0.03, 0, H + .27), (.01, 0, H + .22)], .009, k, cyc=True)
def ham():
    """a cured leg in its string, the cut face to the front"""
    nu, nv = 180, 140; U, A = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 2 * PI, nv, endpoint=False), indexing='ij'); H = .62; R = curve(U, [(0, .022), (.08, .036), (.18, .040), (.34, .075), (.55, .125), (.75, .148), (.9, .125), (.97, .08), (1, .01)]); c, s = np.cos(A), np.sin(A)
    P = np.stack([c * R + .03 * U, s * R * .86, H * (1 - U)], -1); n1, n2 = noise(P, 9, 4), noise(P, 26, 5); net = np.maximum(np.abs(np.sin(A * 5 + U * 26)), np.abs(np.sin(A * 5 - U * 26))); st = ss(.975, .992, net) * ss(.2, .3, U); push = .006 * n1 + .002 * n2 + st * .005 - .006 * (1 - ss(.8, 1, net)) * 0; cut = ss(.0, .02, -P[..., 1] - .062 + .06 * np.abs(U - .72)) * (U > .45)
    P[..., 0] += push * c; P[..., 1] += push * s; P[..., 1] = np.where(cut > .5, np.maximum(P[..., 1], -.066 - .004 * n2), P[..., 1])
    C = mix((.42, .17, .055), (.66, .34, .11), ss(-.4, .5, n1)); C = mix(C, (.20, .07, .03), ss(.3, .7, n2) * .6); C = mix(C, (.84, .72, .48), st); r = np.hypot(P[..., 0] - .022, (P[..., 2] - H * .28)); F = mix((.72, .22, .18), (.86, .46, .38), ss(-.3, .4, noise(P * [1, 1, .4], 40, 6))); F = mix(F, (.88, .78, .62), ss(.105, .118, r)); F = mix(F, (.88, .78, .62), 1 - ss(.020, .026, r)); F = mix(F, (.55, .35, .25), 1 - ss(.008, .013, r)); C = np.where((cut > .5)[..., None], F, C); C = np.where((U < .10)[..., None], np.array([.84, .72, .55]), C)
    sheet(P, C, skin('ham', .45, 0, .2, 80)); hose([(.0, 0, H - .06), (.03, -.03, H + .02), (.0, 0, H + .16), (-.03, .03, H + .02)], .007, paint((.62, .48, .28), (.4, .3, .18), .1, .9), cyc=True)
def ribcut():
    """one rib with its meat on, bone to the front"""
    nu, nv = 90, 60; U, A = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 2 * PI, nv, endpoint=False), indexing='ij'); c, s = np.cos(A), np.sin(A); q = .7; x, z = np.sign(c) * np.abs(c) ** q, np.sign(s) * np.abs(s) ** q; W = .047 * (1 - .5 * np.abs(2 * U - 1) ** 8); T = curve(U, [(0, .035), (.2, .062), (.6, .068), (1, .03)]); P = np.stack([x * W, .17 - .33 * U, .062 + z * T + .02 * np.sin(U * 3)], -1); n1, n2 = noise(P, 22, 7), noise(P, 60, 8); P[..., 0] += n1 * .004 * c; P[..., 2] += n1 * .007 * s
    C = mix((.48, .05, .045), (.70, .17, .13), ss(-.4, .5, n2)); C = mix(C, (.88, .74, .56), ss(.45, .75, z + n1 * .35)); C = mix(C, (.88, .74, .56), ss(.35, .5, n2) * .5); sheet(P, C, skin('meat', .4, 0, .3, 120)); m = paint((.86, .76, .60), (.7, .5, .38), .1, .5); hose([(0, .12, .07), (0, -.05, .085), (0, -.17, .07), (0, -.27, .045)], .015, m); lathe([(1e-5, -.004), (.018, -.004), (.02, .004), (.012, .012), (1e-5, .012)], m, (0, -.27, .045), (1.4, 0, 0), 16)
def links():
    """a string of sausages over a hook"""
    m = skin('meat', .38); y = 0
    for i in range(6):
        nu, nv = 40, 28; U, A = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 2 * PI, nv, endpoint=False), indexing='ij'); R = .032 * np.sin(np.clip(U, .02, .98) * PI) ** .35 + .003; b = .008 * np.sin(U * PI) * (1 if i % 2 else -1); P = np.stack([np.cos(A) * R + b + (.012 if i % 2 else -.012), np.sin(A) * R, 1.0 - i * .155 - U * .15], -1); n = noise(P, 40, 9 + i); C = mix((.40, .07, .045), (.66, .20, .12), ss(-.3, .4, n)); C = mix(C, (.85, .62, .48), ss(.45, .6, n) * .7); C = mix(C, (.75, .6, .4), 1 - ss(.02, .06, np.minimum(U, 1 - U))); sheet(P, C, m)
    k = CHROME(); hose([(0, 0, 1.18), (0, 0, 1.06), (.035, 0, 1.0), (0, 0, .97), (-.03, 0, 1.0)], .007, k)

# ------------------------------------------------------------------ cloth
def sandbag():
    nu, nv = 150, 110; U, A = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 2 * PI, nv, endpoint=False), indexing='ij'); c, s = np.cos(A), np.sin(A); L, W, H = .29, .165, .088; e = 1 - np.abs(U) ** 5; ear = ss(.86, 1, np.abs(U)); wy = W * (e ** .5 * (1 - ear) + ear * .92); hz = H * (e ** .55) + .006; P = np.stack([U * L * (1 + .04 * np.abs(s)), np.sign(c) * np.abs(c) ** .72 * wy, np.sign(s) * np.abs(s) ** .72 * hz + H], -1); n1, n2 = noise(P, 7, 11), noise(P * [3, 1, 1], 9, 12)
    fold = np.sin(np.arctan2(c, .4) * 7 + n1 * 5) * ss(.45, .95, np.abs(U)) * (1 - ear * .4); P[..., 2] = np.maximum(0.001 * n1 + .002, P[..., 2] + n1 * .014 + fold * .006 - .012 * (s > 0) * (1 - U ** 2)); P[..., 1] += n2 * .008 * np.sign(c)
    w = np.sin(P[..., 0] * 900) * np.sin(P[..., 1] * 900); C = mix((.34, .245, .125), (.58, .45, .26), ss(-.6, .6, n1 + fold * .5 + w * .35)); C = mix(C, (.22, .15, .08), ss(.25, .6, n2) * .55); C = mix(C, (.70, .60, .42), ((np.abs(np.abs(U) - .9) < .012) & (np.sin(A * 26) > 0)).astype(float)); sheet(P, C, skin('burlap', .95, 0, .5, 160))
def cot():
    """a steel cot with a striped mattress, a pillow and a folded blanket; its head at -x"""
    m = paint((.34, .40, .33), (.24, .13, .07), .12, .45, .2); r = .021
    for x, h in ((-.97, .95), (.97, .70)):
        hose([(x, -.38, 0), (x, -.38, h - .14), (x, -.345, h - .03), (x, -.24, h), (x, .24, h), (x, .345, h - .03), (x, .38, h - .14), (x, .38, 0)], r, m, 12); hose([(x, -.38, .40), (x, .38, .40)], .013, m); [hose([(x, y, .40), (x, y, h)], .009, m) for y in (-.24, -.12, 0, .12, .24)]; [rod(.028, .05, RUBBER(), (x, y, .025)) for y in (-.38, .38)]
    [hose([(-.97, y, .33), (.97, y, .33)], .018, m) for y in (-.36, .36)]; [hose([(x, -.36, .33), (x, 0, .315), (x, .36, .33)], .005, STEEL()) for x in np.linspace(-.85, .85, 12)]
    def pad(cx, cy, cz, lx, ly, lz, seed, col, sag=.02, ex=.35, puff=.012):
        nu, nv = 150, 90; U, A = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 2 * PI, nv, endpoint=False), indexing='ij'); c, s = np.cos(A), np.sin(A); q = (1 - np.abs(U) ** 14) ** .12; P = np.stack([cx + U * lx, cy + np.sign(c) * np.abs(c) ** ex * ly * (.96 + .04 * q), cz + np.sign(s) * np.abs(s) ** ex * lz * q], -1); n1, n2 = noise(P, 4, seed), noise(P, 13, seed + 1); P[..., 2] += (n1 * puff + n2 * puff * .4) * (s > -.2) - sag * (s > 0) * np.exp(-((U - .1) ** 2) * 3) * (1 - c ** 2 * .5); sheet(P, col(P, U, A, n1, n2), skin('cloth', .95, 0, .3, 120))
    tick = lambda P, U, A, a, b: mix(mix((.72, .68, .56), (.60, .54, .42), ss(-.3, .5, a)), (.16, .22, .34), ((np.sin(P[..., 1] * 2 * PI / .062) > .62) | (np.abs(P[..., 2] - .42) < .006)).astype(float) * .85)
    pad(0, 0, .405, .945, .37, .062, 21, tick); pad(-.70, 0, .505, .17, .27, .055, 23, lambda P, U, A, a, b: mix((.78, .76, .70), (.62, .58, .48), ss(-.2, .6, a + b * .5)), .015, .8, .02)
    wool = lambda P, U, A, a, b: mix(mix((.17, .24, .17), (.27, .35, .24), ss(-.5, .5, a + b)), (.62, .55, .38), ((np.abs(U - .72) < .07) | (np.abs(U + .82) < .04)).astype(float) * .9); pad(.52, 0, .474, .40, .395, .024, 25, wool, .01, .3, .02); hose([(.13, -.395, .47), (.13, -.41, .40), (.14, -.405, .30), (.13, -.40, .24)], .001, STEEL())
def heavybag():
    nu, nv = 220, 120; U, A = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 2 * PI, nv, endpoint=False), indexing='ij'); H = 1.12; R = .185 + .012 * np.sin(U * PI) + .014 * ss(.55, .9, U); R = R * np.minimum(1, ((1 - np.abs(2 * U - 1) ** 30) + 1e-4) ** .5); P = np.stack([np.cos(A) * R, np.sin(A) * R, H * (1 - U)], -1); n1, n2 = noise(P, 5, 31), noise(P * [1, 1, 3], 11, 32); push = n1 * .012 + n2 * .006 - .02 * np.exp(-((U - .45) ** 2) * 60 - ((A - 1.5 * PI) ** 2) * 1.6)
    seam = (np.abs(((A / (2 * PI) * 4) % 1) - .5) < .012) | (np.abs(U - .13) < .006) | (np.abs(U - .87) < .006); band = (np.abs(U - .13) < .03) | (np.abs(U - .87) < .03); tape = (np.abs(U - .47 - n1 * .01) < .07); push = push - seam * .004 + band * .004 + tape * .003; P[..., 0] += push * np.cos(A); P[..., 1] += push * np.sin(A)
    C = mix((.32, .05, .035), (.52, .11, .07), ss(-.4, .5, n1 + n2 * .5)); C = mix(C, (.62, .30, .20), ss(.35, .6, n2) * .5); C = mix(C, (.10, .08, .075), band.astype(float) * .9); C = mix(C, (.52, .52, .50), tape.astype(float) * .95); C = mix(C, (.08, .03, .025), seam.astype(float) * .8); sheet(P, C, skin('leather', .5, 0, .25, 70)); m, c = CHROME(), paint((.10, .08, .075), (.3, .2, .15), .08, .6)
    for i in range(4): a = i * PI / 2 + PI / 4; x, y = math.cos(a), math.sin(a); hose([(x * .195, y * .195, H - .16), (x * .195, y * .195, H + .01), (x * .14, y * .14, H + .13)], .012, c); hose([(x * .14, y * .14, H + .13), (x * .075, y * .075, H + .26), (x * .01, y * .01, H + .38)], .007, m)
    hose([(0, 0, H + .36), (.03, 0, H + .40), (0, 0, H + .44), (-.03, 0, H + .40)], .009, m, cyc=True)

# ------------------------------------------------------------------ leaves
def tower():
    """a white growing pipe, lettuces and strawberries in its cups"""
    w = paint((.74, .76, .72), (.42, .50, .36), .05, .4); rod(.085, 1.9, w, (0, 0, 1.2), b=.01, n=48); lathe([(1e-5, .0), (.27, 0), (.30, .03), (.31, .22), (.29, .25), (.11, .27), (.1, .30), (1e-5, .30)], w, n=48); lathe([(.09, 0), (.105, 0), (.105, .05), (.09, .05)], w, (0, 0, 2.1)); rng = np.random.RandomState(4); leafm = skin('leaf', .5, 0, .2, 60)
    def leaf(M, L, wd, curl, ruff, c0, c1, seed):
        nu, nv = 14, 9; U, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); W = wd * np.sin(np.clip(U * .88 + .1, 0, 1) * PI) ** .7; x = V * W; y = L * np.sin(U * curl) / curl; z = L * (1 - np.cos(U * curl)) / curl * -1 + V ** 2 * W * .5 + ruff * np.sin(U * 16 + V * 3 + seed) * np.abs(V) ** 2; P = np.stack([x, y, z], -1); C = mix(c0, c1, np.clip(np.abs(V) * .6 + U * .5 + noise(P, 30, seed) * .3, 0, 1)); C = mix(C, (.78, .86, .60), (np.abs(V) < .1) * .7); P = P @ np.array(M.to_3x3()).T + np.array(M.translation); sheet(P, C, leafm, False, False)
    for i in range(20):
        a = i * 2.399; z = .46 + i * .083; R = Matrix.Translation((math.cos(a) * .09, math.sin(a) * .09, z)) @ Matrix.Rotation(a - PI / 2, 4, 'Z'); q = lathe([(.022, 0), (.03, .05), (.036, .075), (.03, .075), (.02, .02)], w, n=16); q.data.transform(R @ Matrix.Rotation(-.7, 4, 'X')); kind = i % 3
        cs = [((.10, .30, .04), (.42, .66, .12)), ((.06, .22, .05), (.22, .46, .08)), ((.22, .05, .07), (.45, .42, .14))][kind]
        for j in range(9 if kind != 1 else 7): b = j * 2.399; up = .25 + .75 * (j / 9); M = R @ Matrix.Translation((0, .045, .055)) @ Matrix.Rotation(-.5, 4, 'X') @ Matrix.Rotation(b, 4, 'Z') @ Matrix.Rotation(up * 1.0, 4, 'X'); leaf(M, .15 + rng.rand() * .03, .055 if kind != 1 else .042, 1.3, .010 if kind != 1 else .003, *cs, i * 7 + j)
        if kind == 1:
            for j in range(3): t = np.linspace(0, 1, 9); lathe([(max(1e-5, .021 * math.sin(min(1, u * 1.15 + .02) * PI * .93) ** .6), -.052 * u) for u in t], paint((.62, .035, .03), (.75, .45, .12), .06, .3, scale=40), tuple(R @ Vector(((j - 1) * .045, .10 + (j % 2) * .02, .02 - j * .012))), n=16)

# ------------------------------------------------------------------ the sentry
def sentry_head():
    """an automatic nail gun: receiver, slotted jacket, drum, lens"""
    g, d, s, r = paint((.24, .30, .15), (.42, .42, .40), .1, .5), DARK(), STEEL(), RUBBER(); box((.24, .52, .22), g, (0, .06, .20), b=.022); box((.20, .30, .07), g, (0, .10, .335), b=.016, taper=(.8, .9)); box((.255, .10, .235), d, (0, -.13, .20), b=.012); box((.17, .10, .19), d, (0, .345, .20), b=.02); [box((.012, .034, .10), d, (x, .02 + i * .06, .21), b=.003) for i in range(4) for x in (-.122, .122)]
    for x in (-.058, .058):
        lathe([(.012, -.46), (.034, -.46), (.040, -.45), (.040, -.40), (.030, -.39), (.030, .0), (.036, .01), (.036, .06), (.012, .06)], d, (x, -.25, .205), (PI / 2 * -1, 0, 0), 28) if 0 else rod(.017, .62, s, (x, -.44, .205), (PI / 2, 0, 0)); rod(.033, .30, g, (x, -.33, .205), (PI / 2, 0, 0), b=.006); [rod(.0345, .014, d, (x, -.22 - i * .05, .205), (PI / 2, 0, 0), b=.002) for i in range(6)]; lathe([(.014, 0), (.030, 0), (.034, .01), (.034, .055), (.028, .065), (.014, .065)], d, (x, -.70, .205), (PI / 2, 0, 0), 24)
    box((.20, .05, .05), d, (0, -.30, .16), b=.01); lathe([(1e-5, -.06), (.115, -.06), (.125, -.05), (.125, .05), (.115, .06), (.05, .062), (.045, .075), (1e-5, .075)], g, (.21, .06, .15), (0, PI / 2, 0), 44); [box((.004, .02, .16), d, (.276, .06, .15), (a, 0, 0), .001) for a in (0, 1.05, 2.1)]; [rod(.007, .09, paint((.75, .52, .15), (.5, .3, .1), .1, .3, .8), (.10 + i * .0, -.02 + i * .021, .315 - abs(i - 3) * .004), (0, PI / 2, 0), n=10) for i in range(7)]
    box((.09, .13, .075), d, (-.055, -.05, .41), b=.012); rod(.030, .05, s, (-.055, -.13, .41), (PI / 2, 0, 0)); lathe([(1e-5, 0), (.024, 0), (.018, .008), (1e-5, .011)], paint((.9, .05, .03), (.9, .1, .05), 0, .1, scale=2), (-.055, -.155, .41), (PI / 2, 0, 0), 24); box((.11, .16, .012), g, (-.055, -.07, .455), b=.004); rod(.004, .34, d, (.075, .16, .50), n=10); hose([(-.055, .02, .41), (-.10, .12, .43), (-.13, .22, .34), (-.10, .30, .24)], .010, r); hose([(-.12, .30, .16), (-.17, .20, .06), (-.10, .10, .02)], .012, r); box((.246, .528, .035), stripes(f=9), (0, .06, .118), b=.004); bolts([(x, y, z) for x in (-.122, .122) for y in (-.14, .30) for z in (.14, .27)], .012, s, (0, PI / 2, 0)); lathe([(1e-5, 0), (.10, 0), (.11, .012), (.11, .05), (.09, .06), (1e-5, .06)], d, (0, .04, .03), n=40)
def sentry_base():
    g, d, s = paint((.24, .30, .15), (.42, .42, .40), .12, .5), DARK(), STEEL(); lathe([(1e-5, 0), (.12, 0), (.135, .015), (.135, .05), (.11, .065), (.075, .07), (.07, .14), (1e-5, .14)], d, (0, 0, .86), n=40); rod(.05, .36, s, (0, 0, .70)); lathe([(.05, 0), (.075, 0), (.08, .015), (.08, .075), (.06, .09), (.05, .09)], g, (0, 0, .50), n=32)
    for i in range(3): a = i / 3 * 2 * PI + .52; x, y = math.cos(a), math.sin(a); hose([(x * .07, y * .07, .82), (x * .30, y * .30, .42), (x * .52, y * .52, .05)], .028, g); hose([(x * .07, y * .07, .54), (x * .33, y * .33, .36)], .014, s); lathe([(1e-5, 0), (.075, 0), (.08, .008), (.05, .03), (.03, .055), (1e-5, .055)], d, (x * .53, y * .53, 0), n=24); rod(.036, .05, d, (x * .31, y * .31, .405), (0, .6, a))
    hose([(.03, .10, .84), (.10, .24, .60), (.05, .30, .30), (.20, .42, .02), (.42, .52, .015)], .013, RUBBER())

# ------------------------------------------------------------------ what a tamer has
BRASS = lambda: paint((.62, .40, .12), (.30, .17, .06), .06, .28, .9, 14)
IRON = lambda: paint((.17, .155, .15), (.30, .13, .05), .16, .55, .6, 7)
def ring(m, R, r, M, n=44, k=14, squash=1.0):
    """a turned ring, its axis z before M"""
    P = np.array([[((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a) * squash, r * math.sin(b)) for b in np.linspace(0, 2 * PI, k, endpoint=False)] for a in np.linspace(0, 2 * PI, n, endpoint=False)]); F = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k)]; me = bpy.data.meshes.new('r'); me.from_pydata(P.reshape(-1, 3).tolist(), [], F)
    for p in me.polygons: p.use_smooth = True
    o = put(link(me), m); o.data.transform(M); return o
def chain(pts, m, R=.022, r=.006):
    """links hung through points"""
    c = [Vector(p) for p in pts]; L = [0]; [L.append(L[-1] + (c[i] - c[i - 1]).length) for i in range(1, len(c))]; n = max(1, round(L[-1] / (R * 2.35)))
    for q in range(n):
        s = (q + .5) / n * L[-1]; i = next(j for j in range(1, len(L)) if L[j] >= s - 1e-9); t = (s - L[i - 1]) / max(1e-6, L[i] - L[i - 1]); p = c[i - 1].lerp(c[i], t); d = (c[i] - c[i - 1]).normalized(); ring(m, R, r, Matrix.Translation(p) @ d.to_track_quat('Y', 'Z').to_matrix().to_4x4() @ Matrix.Rotation(PI / 2 * (q % 2) + .35, 4, 'Y') @ Matrix.Diagonal((.68, 1.32, 1, 1)), 24, 10)
def thick(o, t):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=t); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def strap(R0, h, t, m, col, sq=1.0, n=140, z=0, lean=0):
    """a leather band standing in a ring"""
    nv = 28; U, A = np.meshgrid(np.linspace(0, 2 * PI, n + 1), np.linspace(0, 2 * PI, nv, endpoint=False), indexing='ij'); c, s = np.cos(A), np.sin(A); r = R0 + np.sign(c) * np.abs(c) ** .45 * t; H = z + np.sign(s) * np.abs(s) ** .45 * h; P = np.stack([np.cos(U) * (r + lean * H), np.sin(U) * (r + lean * H) * sq, H], -1); n1, n2 = noise(P, 9, 41), noise(P, 34, 42); return sheet(P, col(P, U, A, n1, n2), m, True, False)
HIDE = lambda P, U, A, a, b: mix(mix((.22, .075, .03), (.44, .18, .07), ss(-.5, .5, a + b * .4)), (.66, .52, .32), ((np.abs(np.abs(np.sin(A)) - .80) < .05) & (np.cos(A) > 0) & (np.sin(U * 90) > -.2)).astype(float) * .85)
def collar():
    """a studded leather collar with its tag, and the chain it is led by"""
    strap(.15, .036, .010, skin('hide', .5, 0, .25, 80), HIDE, .92); k, b = CHROME(), BRASS()
    for i in range(18):
        a = i / 18 * 2 * PI + .1
        if abs(math.sin((a + PI / 2) / 2)) < .22 or abs(a - PI / 2) < .3: continue
        lathe([(1e-5, .012), (.007, .0105), (.012, .005), (.0135, 0)], b, (math.cos(a) * .160, math.sin(a) * .160 * .92, 0), (0, PI / 2, a), 14)
    box((.056, .012, .062), k, (0, .147, 0), b=.004); box((.036, .02, .042), DARK(), (0, .147, 0), b=.004); hose([(0, .158, -.02), (0, .164, 0), (0, .158, .024)], .0035, k); ring(k, .024, .0048, Matrix.Translation((0, -.160, -.012)) @ Matrix.Rotation(PI / 2, 4, 'X')); lathe([(1e-5, -.002), (.030, -.002), (.032, 0), (.030, .002), (1e-5, .002)], b, (.004, -.170, -.062), (PI / 2 + .12, 0, 0), 30); lathe([(1e-5, 0), (.020, 0), (.022, .001), (1e-5, .0015)], paint((.42, .26, .07), (.2, .1, .04), .1, .5, .5), (.004, -.1735, -.062), (PI / 2 + .12, 0, 0), 24); ring(k, .010, .0022, Matrix.Translation((.002, -.166, -.030)) @ Matrix.Rotation(PI / 2, 4, 'Y'), 18, 8)
    chain([(.022, -.166, -.02), (.10, -.21, -.085), (.17, -.17, -.12), (.225, -.06, -.115), (.235, .05, -.09)], k, .0155, .0042); hose([(.235, .05, -.09), (.245, .11, -.085), (.225, .16, -.085), (.195, .13, -.09), (.22, .07, -.09)], .0095, paint((.36, .13, .05), (.5, .3, .15), .1, .6))
def collars():
    """the pair of them, one through the other"""
    collar(); a = OBJ[:]; OBJ.clear(); collar(); b = OBJ[:]
    for o in a: o.data.transform(Matrix.Translation((-.10, 0, .05)) @ Matrix.Rotation(.55, 4, 'Y') @ Matrix.Rotation(.3, 4, 'X'))
    for o in b: o.data.transform(Matrix.Translation((.10, .06, -.04)) @ Matrix.Rotation(-.75, 4, 'Y') @ Matrix.Rotation(-.35, 4, 'X') @ Matrix.Rotation(.5, 4, 'Z'))
    OBJ[:] = a + b
def valve():
    """what is screwed to the skull: a steel band, its four bone screws, and the brass valve with its wheel"""
    s, b, d, r, cu = STEEL(), BRASS(), DARK(), paint((.62, .045, .03), (.30, .28, .26), .08, .4), paint((.62, .27, .12), (.16, .34, .28), .08, .3, .8); strap(.135, .016, .006, skin('steel', .3, .8), lambda P, U, A, a, b_: mix((.40, .42, .43), (.62, .64, .64), ss(-.4, .5, a + b_ * .5)), 1.12)
    for i in range(4): a = i * PI / 2 + PI / 4; q = Matrix.Translation((math.cos(a) * .135, math.sin(a) * .151, 0)); rot = (0, PI / 2, a); p = tuple(q.translation); rod(.0125, .034, b, p, rot, .002, 6); rod(.0052, .085, s, (p[0] * .82, p[1] * .82, 0), rot, .001, 12); lathe([(1e-5, 0), (.018, 0), (.018, .008), (.010, .012), (1e-5, .012)], b, (p[0] * 1.13, p[1] * 1.13, 0), rot, 12)
    hose([(0, -.151, .005), (0, -.14, .075), (0, -.06, .125), (0, .06, .125), (0, .14, .075), (0, .151, .005)], .0085, s); hose([(-.135, 0, .005), (-.12, 0, .07), (-.05, 0, .122), (.05, 0, .122), (.12, 0, .07), (.135, 0, .005)], .0085, s)
    lathe([(1e-5, .108), (.036, .108), (.038, .112), (.038, .126), (.026, .132), (.026, .150), (.034, .156), (.036, .172), (.034, .186), (.022, .192), (.018, .205), (.021, .208), (.021, .216), (.010, .220), (.0065, .222), (.0065, .262), (1e-5, .262)], b, n=36); rod(.019, .15, b, (0, 0, .171), (0, PI / 2, 0), .003, 28)
    for q in (-1, 1): rod(.027, .020, b, (q * .070, 0, .171), (0, PI / 2, 0), .002, 6); rod(.022, .010, b, (q * .052, 0, .171), (0, PI / 2, 0), .002, 24)
    ring(r, .058, .0078, Matrix.Translation((0, 0, .254))); [hose([(math.cos(a) * .009, math.sin(a) * .009, .254), (math.cos(a) * .033, math.sin(a) * .033, .249), (math.cos(a) * .056, math.sin(a) * .056, .254)], .0055, r) for a in np.linspace(0, 2 * PI, 6)[:-1]]; lathe([(1e-5, .246), (.013, .246), (.014, .262), (.008, .266), (1e-5, .267)], b, n=6)
    hose([(.078, 0, .171), (.115, -.01, .172), (.150, -.03, .140), (.158, -.045, .06), (.150, -.05, .008)], .0078, cu); hose([(-.078, 0, .171), (-.115, .01, .175), (-.155, .03, .135), (-.160, .05, .06), (-.146, .05, .008)], .0078, cu); lathe([(1e-5, 0), (.026, 0), (.029, .003), (.029, .012), (.026, .015), (.024, .012), (1e-5, .012)], b, (0, -.040, .171), (PI / 2, 0, 0), 30); lathe([(1e-5, .0125), (.0235, .0125), (1e-5, .013)], paint((.86, .84, .74), (.6, .55, .4), .04, .4), (0, -.040, .171), (PI / 2, 0, 0), 24); box((.0026, .001, .020), r, (.004, -.0535, .176), (0, .5, 0), .0003)
def shackle():
    """a collar for something very large: forged halves, a hinge, a padlock, links as thick as a wrist"""
    m, d = IRON(), paint((.30, .29, .28), (.36, .15, .05), .14, .4, .8); strap(.40, .085, .034, skin('iron', .6, .5, .5, 26), lambda P, U, A, a, b: mix(mix((.13, .12, .115), (.26, .24, .23), ss(-.4, .5, a + b * .5)), (.36, .14, .045), ss(.12, .5, a - b * .4) * .8), .94)
    for z in (-.085, .085): strap(.402, .016, .046, skin('iron', .5, .6, .4, 26), lambda P, U, A, a, b: mix((.22, .21, .20), (.40, .37, .35), ss(-.4, .5, a + b)), .94, z=z)
    for i in range(14): a = i / 14 * 2 * PI + .22; lathe([(1e-5, .026), (.013, .023), (.021, .012), (.023, 0)], d, (math.cos(a) * .432, math.sin(a) * .432 * .94, 0), (0, PI / 2, a), 16)
    rod(.034, .24, d, (0, .41, 0), n=24); [box((.13, .07, .055), m, (0, .405, z), b=.012) for z in (-.07, 0, .07)]; box((.055, .11, .15), m, (-.045, -.43, 0), b=.012); box((.055, .11, .15), m, (.045, -.43, 0), b=.012)
    b = BRASS(); box((.150, .062, .150), b, (0, -.475, -.155), b=.014); hose([(-.048, -.475, -.09), (-.048, -.475, .0), (-.02, -.475, .045), (.02, -.475, .045), (.048, -.475, .0), (.048, -.475, -.09)], .0145, d); lathe([(1e-5, 0), (.021, 0), (.021, .004), (1e-5, .004)], d, (0, -.505, -.150), (PI / 2, 0, 0), 24); box((.008, .004, .026), DARK(), (0, -.510, -.158), b=.001); bolts([(x, -.505, z) for x in (-.055, .055) for z in (-.215, -.10)], .008, d, (PI / 2, 0, 0))
    ring(d, .066, .021, Matrix.Translation((.455, -.02, 0)) @ Matrix.Rotation(PI / 2, 4, 'X')); chain([(.52, -.02, -.02), (.66, -.12, -.11), (.66, -.34, -.15), (.50, -.52, -.16), (.26, -.62, -.16)], d, .068, .0195)
def saddle():
    """a riding saddle: felt under it, tooled leather, a horn, wooden stirrups"""
    lea = skin('hide', .45, 0, .3, 70)
    def drape(R, zc, th, y0, y1, thk, m, col, nz=0.004, sx=1.0, flare=0.0, corner=.12):
        nu, nv = 90, 110; V, U = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); cut = 1 - ss(1 - corner, 1, np.abs(V)) * .16; T = V * th; Y = (y0 + y1) / 2 + U * (y1 - y0) / 2 * cut; r = R * (1 + flare * np.abs(V) ** 2); P = np.stack([np.sin(np.clip(T, -1.62, 1.62)) * r * sx, Y, zc + np.where(np.abs(T) < 1.62, np.cos(T) * R, math.cos(1.62) * R - (np.abs(T) - 1.62) * R)], -1); n1, n2 = noise(P, 6, 51), noise(P, 22, 52); P[..., 0] += n1 * nz * 2 * np.sign(V); P[..., 2] += n1 * nz; return thick(sheet(P, col(P, V, U, n1, n2), m, False, False), thk)
    wool = lambda P, V, U, a, b: mix(mix((.16, .20, .24), (.26, .32, .36), ss(-.5, .5, a + b)), (.66, .52, .28), ((np.abs(np.abs(U) - .84) < .05) | (np.abs(np.abs(U) - .66) < .02)).astype(float) * .9); drape(.250, .28, 2.05, -.36, .38, .020, skin('felt', .95, 0, .5, 140), wool, .008)
    def tool(P, V, U, a, b): e = np.maximum(ss(.90, .93, np.abs(U)), ss(.93, .955, np.abs(V))); f = ((np.sin(V * 34) * np.sin(U * 26)) > .55) & (np.abs(U) > .55); C = mix((.32, .125, .045), (.58, .27, .10), ss(-.5, .5, a + b * .5)); C = mix(C, (.17, .06, .025), f.astype(float) * .6); return mix(C, (.14, .05, .02), e * .85)
    drape(.272, .285, 1.70, -.29, .32, .014, lea, tool, .004); [drape(.300, .275, 2.35, y - .075, y + .075, .013, lea, tool, .003, 1.0, .02, .3) for y in (-.06,)]
    nu, nv = 110, 70; U, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); w = curve(U, [(0, .085), (.15, .105), (.4, .125), (.7, .185), (.9, .200), (1, .175)]); z = curve(U, [(0, .660), (.10, .640), (.25, .585), (.5, .560), (.75, .590), (.92, .690), (1, .755)]); P = np.stack([V * w, -.235 + U * .50 + .05 * V ** 2 * (U > .8) * (U - .8) * -5, z - np.abs(V) ** 2.4 * curve(U, [(0, .11), (.3, .085), (.7, .06), (1, .085)])], -1); n1, n2 = noise(P, 8, 53), noise(P, 26, 54); q = ((np.abs((U * 11 + V * 5) % 1 - .5) < .04) | (np.abs((U * 11 - V * 5) % 1 - .5) < .04)) & (U > .28) & (U < .82) & (np.abs(V) < .72); P[..., 2] -= q * .003; C = mix((.42, .18, .07), (.70, .36, .15), ss(-.5, .5, n1 + n2 * .4)); C = mix(C, (.24, .09, .035), q.astype(float) * .7); C = mix(C, (.16, .06, .025), ss(.88, .94, np.abs(V)) * .8); thick(sheet(P, C, lea, False, False), .034); rim = paint((.17, .06, .025), (.4, .2, .1), .08, .4)
    hose([tuple(P[-1, j]) for j in range(0, nv, 9)] + [tuple(P[-1, -1])], .017, rim); hose([tuple(P[i, 0]) for i in range(nu - 1, -1, -18)], .011, rim); hose([tuple(P[i, -1]) for i in range(nu - 1, -1, -18)], .011, rim)
    lathe([(.050, .60), (.036, .64), (.024, .69), (.021, .725), (.030, .742), (.052, .752), (.054, .764), (.044, .776), (1e-5, .780)], rim, (0, -.225, 0), (0, 0, 0), 32); hose([(-.10, -.20, .56), (-.05, -.225, .645), (0, -.232, .665), (.05, -.225, .645), (.10, -.20, .56)], .024, rim); wd = paint((.46, .26, .11), (.24, .12, .05), .1, .6)
    for q in (-1, 1):
        x = q * .318; hose([(x, -.115, .02), (x, -.125, -.08), (x, -.105, -.13), (x, .0, -.14), (x, .01, -.13), (x, .025, -.08), (x, -.005, .02)], .013, wd); hose([(x, -.115, .02), (x, -.055, .05), (x, -.005, .02)], .013, wd); box((.085, .125, .020), wd, (x, -.05, -.135), b=.007); [lathe([(1e-5, .008), (.014, .006), (.021, 0)], CHROME(), (q * .292, y, .40), (0, q * PI / 2, 0), 18) for y in (-.20, .20)]; hose([(q * .285, .20, .40), (q * .31, .215, .28), (q * .305, .20, .14)], .005, rim); hose([(q * .285, .21, .40), (q * .312, .235, .30), (q * .306, .235, .18)], .005, rim)
def chip():
    """an implant: a black ceramic body, gold legs, a gold lid, a coil and its one green light"""
    c, g, cu = paint((.05, .055, .06), (.18, .18, .18), .05, .35), paint((.86, .56, .16), (.5, .28, .08), .04, .2, .9, 20), paint((.66, .28, .12), (.3, .12, .05), .05, .3, .8); box((.62, .62, .10), c, (0, 0, .09), b=.022); box((.36, .36, .022), g, (-.05, .05, .148), b=.008); box((.27, .27, .010), paint((.70, .44, .12), (.4, .22, .06), .05, .35, .8), (-.05, .05, .161), b=.004)
    for i in range(7):
        t = -.24 + i * .08
        for a in range(4): R = Matrix.Rotation(a * PI / 2, 4, 'Z'); f = lambda p: tuple(R @ Vector(p)); hose([f((t, -.30, .10)), f((t, -.355, .10)), f((t, -.375, .06)), f((t, -.385, .012)), f((t, -.435, .008))], .0125, g, 5)
    [ring(cu, .078, .0095, Matrix.Translation((.215, -.215, .150 + i * .016)), 36, 10) for i in range(4)]; lathe([(1e-5, .0), (.036, 0), (.036, .06), (.030, .07), (1e-5, .07)], DARK(), (.215, -.215, .14), n=26); lathe([(1e-5, .052), (.024, .042), (.040, .020), (.044, 0)], paint((.12, .85, .32), (.3, 1, .5), 0, .1, 0, 3), (-.215, -.225, .14), n=28); [hose([(x, -.225 + (x + .15) * .2, .143), (x + .03, -.13, .143), (x + .05, -.10, .146)], .006, g, 5) for x in (-.14, -.09, -.04, .01, .06)]; box((.10, .05, .03), paint((.50, .38, .24), (.3, .2, .1), .05, .4), (.235, .235, .15), b=.006); box((.10, .05, .03), paint((.50, .38, .24), (.3, .2, .1), .05, .4), (.235, .165, .15), b=.006)
def sentry():
    sentry_head()
    for o in OBJ: o.data.transform(Matrix.Translation((0, 0, .98)))
    sentry_base()

# ------------------------------------------------------------------ the presses
def hopper():
    """the little press that pays: cabinet, chute, gauge, two posts and a head; its ram is hopper_ram"""
    g, y, d, s, k = paint((.12, .27, .16), (.36, .36, .34), .1, .45), paint((.68, .42, .05), (.25, .22, .2), .1, .45), DARK(), STEEL(), CHROME(); box((.90, .66, .86), g, (0, 0, .49), b=.035); box((.96, .72, .07), d, (0, 0, .035), b=.012); box((.96, .72, .09), y, (0, 0, .945), b=.018); box((.62, .52, .03), s, (0, 0, .998), b=.008); box((.90, .012, .05), stripes(f=8), (0, -.362, .945), b=.003)
    box((.46, .02, .50), g, (-.16, -.335, .50), b=.012); [rod(.012, .07, k, (-.385, -.345, z)) for z in (.32, .68)]; hose([(.02, -.345, .58), (.02, -.385, .56), (.02, -.385, .46), (.02, -.345, .44)], .010, k); [box((.26, .012, .014), d, (-.16, -.347, .60 + i * .03), (.4, 0, 0), .003) for i in range(4)]
    lathe([(1e-5, 0), (.062, 0), (.070, .008), (.070, .03), (.062, .036), (.058, .030), (1e-5, .030)], k, (.28, -.33, .74), (PI / 2, 0, 0), 36); lathe([(1e-5, 0), (.056, 0), (1e-5, .001)], paint((.86, .84, .74), (.7, .66, .5), .04, .4), (.28, -.361, .74), (PI / 2, 0, 0), 32); box((.005, .003, .046), paint((.7, .05, .03), (.7, .05, .03), 0), (.29, -.364, .752), (0, .5, 0), .001); [box((.004, .002, .012), d, (.28 + math.sin(a) * .045, -.3635, .74 + math.cos(a) * .045), (0, a, 0), .0005) for a in np.linspace(-2.2, 2.2, 9)]
    box((.24, .05, .17), d, (.28, -.33, .48), b=.01); box((.27, .20, .02), s, (.28, -.42, .385), (-.5, 0, 0), .006); [box((.015, .20, .09), y, (.28 + q * .135, -.42, .415), (-.5, 0, 0), .005) for q in (-1, 1)]; box((.34, .24, .10), y, (.28, -.50, .20), b=.012); box((.29, .19, .06), d, (.28, -.50, .235), b=.01)
    for q in (-1, 1): rod(.045, 1.02, k, (q * .37, 0, 1.45)); lathe([(.045, 0), (.075, 0), (.08, .01), (.08, .05), (.065, .065), (.045, .065)], d, (q * .37, 0, .99), n=32); lathe([(1e-5, 0), (.07, 0), (.07, .05), (.05, .06), (1e-5, .06)], d, (q * .37, 0, 2.13), n=6)
    box((.96, .46, .26), y, (0, 0, 2.0), b=.03); box((.70, .012, .13), d, (0, -.235, 2.0), b=.006); box((.60, .008, .06), stripes(f=8), (0, -.243, 2.0), b=.002); rod(.13, .22, d, (0, 0, 2.22), b=.015, n=40); bolts([(.10 * math.cos(a), .10 * math.sin(a), 2.335) for a in np.linspace(0, 2 * PI, 7)[:-1]], .014, s); hose([(.10, .05, 2.30), (.30, .20, 2.42), (.50, .30, 2.10), (.52, .30, 1.2), (.46, .26, .80)], .024, RUBBER()); hose([(-.10, .05, 2.30), (-.32, .20, 2.40), (-.52, .30, 2.0), (-.52, .30, 1.1), (-.46, .26, .70)], .024, RUBBER()); bolts([(x, -.335, z) for x in (-.41, .10) for z in (.16, .84)], .014, s, (PI / 2, 0, 0))
def hopper_ram(): k, s = CHROME(), STEEL(); rod(.075, .80, k, (0, 0, .56), n=40); lathe([(.075, 0), (.13, 0), (.14, .012), (.14, .05), (.075, .07)], DARK(), (0, 0, .12), n=36); box((.54, .46, .12), s, (0, 0, .065), b=.014); box((.545, .465, .035), stripes(f=8), (0, 0, .10), b=.003)
def bigpress():
    """the great press: two posts, a crown, a bed; its ram is bigpress_ram"""
    y, d, s, k = paint((.66, .40, .05), (.22, .20, .19), .1, .45), DARK(), STEEL(), CHROME()
    for q in (-1, 1):
        box((.12, .50, 2.62), y, (q * .97, 0, 1.36), b=.02); [box((.20, .05, 2.62), y, (q * .97, e * .235, 1.36), b=.012) for e in (-1, 1)]; rod(.05, 2.1, k, (q * .76, 0, 1.40), n=36); box((.30, .62, .10), d, (q * .97, 0, .05), b=.015); bolts([(q * .97 + a, e, .11) for a in (-.1, .1) for e in (-.26, .26)], .026, s); box((.215, .012, .46), stripes(f=6), (q * .97, -.268, .36), b=.003); bolts([(q * .97 + a, -.265, z) for a in (-.065, .065) for z in (.80, 1.25, 1.7, 2.15)], .016, s, (PI / 2, 0, 0)); [box((.13, .44, .02), y, (q * .97, 0, z), b=.004) for z in (.9, 1.4, 1.9)]
    box((2.24, .60, .46), y, (0, 0, 2.66), b=.035); box((1.86, .02, .20), d, (0, -.302, 2.66), b=.008); box((1.80, .008, .07), stripes(f=5), (0, -.313, 2.50), b=.002); lathe([(1e-5, 0), (.27, 0), (.28, .015), (.28, .06), (.23, .075), (.23, .42), (.25, .43), (.25, .48), (.12, .52), (1e-5, .52)], d, (0, 0, 2.89), n=48); bolts([(.255 * math.cos(a), .255 * math.sin(a), 2.955) for a in np.linspace(0, 2 * PI, 11)[:-1]], .02, s); box((1.86, .94, .30), s, (0, 0, .17), b=.03); box((1.70, .84, .05), k, (0, 0, .34), b=.01); [box((.03, .85, .02), d, (x, 0, .362), b=.004) for x in (-.6, -.3, 0, .3, .6)]; box((1.70, .02, .10), stripes(f=6), (0, -.475, .20), b=.004)
    for q in (-1, 1): hose([(q * .22, .05, 3.2), (q * .60, .12, 3.42), (q * 1.12, .20, 3.0), (q * 1.16, .28, 1.6), (q * 1.12, .28, .5)], .034, RUBBER()); hose([(q * .22, .12, 3.1), (q * .55, .2, 3.25), (q * 1.06, .27, 2.9), (q * 1.08, .32, 1.6), (q * 1.06, .32, .45)], .022, RUBBER())
def bigpress_ram(): k, s = CHROME(), STEEL(); rod(.14, 1.60, k, (0, 0, .95), n=48); lathe([(.14, 0), (.24, 0), (.25, .015), (.25, .07), (.14, .10)], DARK(), (0, 0, .22), n=44); box((1.38, .78, .22), s, (0, 0, .11), b=.022); box((1.385, .785, .07), stripes(f=6), (0, 0, .14), b=.004); bolts([(x, e, .225) for x in (-.6, .6) for e in (-.3, .3)], .026, s)

def sweep(R0, R1, w, a0, a1, m, loc, n=34):
    """a bent plate round the x axis: from the back (0) over the top (pi/2) to the front (pi)"""
    c = [(-w / 2, R0), (w / 2, R0), (w / 2, R1), (-w / 2, R1)]; P = np.array([[(x, math.cos(a) * r, math.sin(a) * r) for x, r in c] for a in np.linspace(a0, a1, n)]); o = sheet(P, np.ones(P.shape), m, loc=loc)
    for q in o.data.polygons: q.use_smooth = False
    return o
def grinder():
    """a wet grinder on its own iron stand: trough, guard, motor, rest; its stone is grindwheel, its axle at z .98"""
    g, y, d, s, k = paint((.13, .24, .17), (.34, .33, .31), .1, .45), paint((.66, .40, .05), (.22, .20, .19), .1, .45), DARK(), STEEL(), CHROME(); box((1.02, .66, .05), d, (.16, 0, .025), b=.012); bolts([(x, e, .052) for x in (-.29, .61) for e in (-.27, .27)], .018, s)
    for q in (-1, 1):
        box((.055, .50, .88), g, (q * .20, 0, .48), b=.018, taper=(1, .42)); box((.075, .54, .05), g, (q * .20, 0, .075), b=.014); box((.085, .19, .07), d, (q * .20, 0, .945), b=.018); lathe([(1e-5, -.055), (.062, -.055), (.070, -.045), (.070, .045), (.062, .055), (1e-5, .055)], d, (q * .20, 0, .98), (0, PI / 2, 0), 28); bolts([(q * .20, e, .988) for e in (-.075, .075)], .014, s)
    for e in (-1, 1): rod(.018, .40, s, (0, e * .20, .28), (0, PI / 2, 0))
    box((.335, .60, .19), s, (0, 0, .57), b=.03, taper=(1.0, 1.12)); box((.29, .58, .012), paint((.03, .07, .08), (.05, .10, .11), .1, .1), (0, 0, .662), b=.003); hose([(.0, .31, .54), (.0, .40, .52), (.05, .42, .3), (.12, .36, .05)], .016, RUBBER()); rod(.024, 1.02, k, (.14, 0, .98), (0, PI / 2, 0))
    lathe([(1e-5, -.19), (.10, -.19), (.13, -.175), (.135, -.16)] + [q for i in range(8) for q in ((.135, -.15 + i * .036), (.155, -.148 + i * .036), (.155, -.130 + i * .036), (.135, -.128 + i * .036))] + [(.135, .15), (.15, .155), (.15, .18), (.12, .20), (.05, .21), (1e-5, .21)], g, (.50, 0, .98), (0, PI / 2, 0), 44); box((.26, .24, .78), g, (.50, 0, .43), b=.03, taper=(1.05, .9)); box((.13, .09, .13), d, (.50, -.14, .90), b=.015); rod(.017, .03, paint((.6, .05, .03)), (.47, -.195, .92), (PI / 2, 0, 0)); rod(.017, .03, paint((.05, .4, .1)), (.53, -.195, .92), (PI / 2, 0, 0)); box((.17, .006, .10), k, (.50, -.128, .52), b=.002); box((.255, .012, .06), stripes(f=9), (.50, -.122, .20), b=.003); hose([(.62, .05, .9), (.72, .1, .8), (.70, .16, .4), (.62, .2, .04)], .013, RUBBER())
    a0, a1 = -.35, 2.05; sweep(.462, .474, .215, a0, a1, y, (0, 0, .98)); [sweep(.33, .474, .010, a0, a1, y, (q * .104, 0, .98)) for q in (-1, 1)]; [bolts([(.111 * q, math.cos(a) * .44, .98 + math.sin(a) * .44)], .010, s, (0, PI / 2 * q, 0)) for q in (-1, 1) for a in (.1, .7, 1.3, 1.85)]; sweep(.475, .478, .16, 1.0, 1.55, stripes(f=9), (0, 0, .98), 10)
    box((.23, .13, .018), s, (0, -.505, .955), (.10, 0, 0), .004); [box((.018, .16, .05), d, (q * .13, -.42, .92), (.25, 0, 0), .005) for q in (-1, 1)]; [rod(.012, .34, k, (q * .13, -.33, .82), (-.9, 0, 0)) for q in (-1, 1)]
    hose([(.0, .30, 1.36), (.0, .22, 1.62), (.0, .02, 1.66), (.0, -.06, 1.56)], .012, k); lathe([(1e-5, 0), (.05, 0), (.055, .01), (.055, .11), (.045, .125), (1e-5, .125)], s, (0, .30, 1.28), n=28)
def grindwheel():
    """its stone, worn hollow, on an iron hub"""
    n, nv = 88, 14; pr = [(.05, .066), (.12, .066), (.30, .066), (.40, .066), (.424, .058), (.432, .04), (.428, .014), (.428, -.014), (.432, -.04), (.424, -.058), (.40, -.066), (.30, -.066), (.12, -.066), (.05, -.066)]; A = np.linspace(0, 2 * PI, n, endpoint=False); P = np.array([[(x, math.cos(a) * r, math.sin(a) * r) for r, x in pr] for a in np.append(A, 2 * PI)]); N = noise(P, 9, 3); P[..., 1:] *= (1 + N[..., None] * .006); C = mix((.40, .33, .25), (.66, .58, .46), ss(-.5, .6, N)); C = C * (1 - .45 * (noise(P, 46, 5) > .42)[..., None]); R = np.hypot(P[..., 1], P[..., 2]); C = mix(C, (.24, .20, .17), ((R > .41) & (noise(P, 6, 8) > -.1)).astype(float) * .55); sheet(P, C, skin('stone', .9, 0, .5, 90), caps=False)
    s, d = STEEL(), DARK(); [lathe([(1e-5, .066), (.115, .066), (.12, .072), (.115, .082), (.06, .086), (.05, .105), (1e-5, .105)], s, (0, 0, 0), (0, q * PI / 2, 0), 32) for q in (-1, 1)]; [bolts([(q * .083, math.cos(i * PI / 3) * .088, math.sin(i * PI / 3) * .088)], .011, d, (0, q * PI / 2, 0)) for q in (-1, 1) for i in range(6)]
def scope():
    """the great round scope on its desk: a deep iron drum, a bolted bezel (its glass is drawn live), a sloped board of switches"""
    g, l, d, s, k = paint((.17, .23, .19), (.36, .35, .32), .1, .45), paint((.36, .40, .33), (.22, .20, .17), .08, .5), DARK(), STEEL(), CHROME(); lamp = lambda c: paint(c, c, 0, .3, 0, 9, .1); Z = 1.72
    box((2.50, .66, .74), g, (0, .05, .41), b=.03); box((2.44, .60, .06), d, (0, .05, .03), b=.01); [box((.58, .014, .56), l, (x, -.283, .42), b=.012) for x in (-.93, -.31, .31, .93)]; [[box((.30, .010, .016), d, (x, -.292, .60 - i * .034), b=.003) for i in range(5)] for x in (-.93, .93)]; [rod(.013, .10, k, (x + .22, -.305, .42)) for x in (-.93, -.31, .31, .93)]; [bolts([(x + a, -.29, z) for a in (-.26, .26) for z in (.17, .67)], .010, s, (PI / 2, 0, 0)) for x in (-.93, -.31, .31, .93)]
    box((2.70, .90, .07), l, (0, -.02, .815), b=.018); box((2.40, .30, .10), g, (0, -.26, .885), (.42, 0, 0), .014); u = lambda x, q: (x, -.27 + q * .11 - .02, .945 + q * .05)
    for i in range(12): x = -1.08 + i * .1; lathe([(1e-5, 0), (.026, 0), (.028, .006), (.024, .034), (1e-5, .036)], d, u(x, -.5), (.42, 0, 0), 18); lathe([(1e-5, 0), (.017, 0), (.017, .010), (1e-5, .018)], lamp([(.9, .45, .05), (.75, .08, .04), (.12, .7, .2)][(i * 5) % 3]), u(x, .5), (.42, 0, 0), 16)
    for i in range(3): x = .34 + i * .26; lathe([(1e-5, 0), (.092, 0), (.098, .008), (.098, .026), (.086, .030), (.082, .020), (1e-5, .020)], k, u(x, 0), (.42, 0, 0), 32); lathe([(1e-5, 0), (.080, 0), (1e-5, .001)], paint((.82, .80, .68), (.62, .58, .44), .05, .4), tuple(np.add(u(x, 0), (0, -.009, .020))), (.42, 0, 0), 28); box((.006, .066, .003), lamp((.6, .04, .02)), tuple(np.add(u(x + .014, .2), (0, -.010, .024))), (.42, 0, -.5 + i * .5), .001)
    rot = (PI / 2, 0, 0); lathe([(1e-5, -.52), (.62, -.52), (.80, -.47), (.98, -.30), (1.06, -.14), (1.08, -.05), (1.13, -.04), (1.15, -.02), (1.15, .05), (1.13, .075), (1.02, .09), (.985, .075), (.955, .03), (.950, .0), (1e-5, .0)], g, (0, 0, Z), rot, 72); lathe([(.948, 0), (.955, .035), (.99, .080), (1.0, .088), (.965, .092), (.935, .05), (.930, .0)], k, (0, 0, Z), rot, 72); bolts([(math.cos(i * PI / 10) * 1.075, -.083, Z + math.sin(i * PI / 10) * 1.075) for i in range(20)], .026, s, (PI / 2, 0, 0)); lathe([(1e-5, 0), (.94, 0), (1e-5, .001)], paint((.01, .05, .03), (.01, .05, .03), 0, .1), (0, -.004, Z), rot, 48)
    [box((.16, .40, .62), g, (q * .74, .27, 1.10), (0, q * -.32, 0), .025) for q in (-1, 1)]; [hose([(q * .82, .30, 1.9), (q * 1.22, .34, 1.8), (q * 1.28, .30, 1.2), (q * 1.12, .26, .84)], .030, RUBBER()) for q in (-1, 1)]; hose([(.70, .30, 2.1), (1.12, .36, 2.05), (1.20, .34, 1.4), (1.02, .30, .84)], .020, paint((.5, .10, .05), (.3, .06, .04), .05, .6)); box((.62, .05, .10), l, (0, -.02, Z + 1.185), b=.012); [rod(.022, .03, lamp(c), (x, -.05, Z + 1.185), rot) for x, c in ((-.18, (.9, .45, .05)), (0, (.75, .08, .04)), (.18, (.12, .7, .2)))]

def lockcut():
    """a pin lock the size of a table, cut open down the middle, on an iron stand; its plug is lockplug"""
    b, c, i, s = paint((.55, .36, .10), (.24, .14, .04), .05, .3, .3), paint((.24, .14, .045), (.12, .07, .02), .05, .5, .2), paint((.12, .15, .14), (.34, .33, .31), .08, .5), STEEL(); Z = 1.25
    box((1.96, .38, .20), b, (0, 0, Z + .64), b=.045); box((1.96, .38, .24), b, (0, 0, Z - .34), b=.045); box((.20, .38, 1.10), b, (.93, 0, Z + .14), b=.04); box((1.86, .05, .90), c, (0, .165, Z + .16), b=.006); lathe([(1e-5, -.03), (.40, -.03), (.44, -.02), (.45, .02), (.44, .07), (.38, .10), (.20, .11), (1e-5, .11)], b, (1.02, .0, Z + .14), (0, PI / 2, 0), 48)
    for q in range(6):
        x = -.70 + q * .28; [box((.045, .25, .44), b, (x + e * .068, .02, Z + .34), b=.010) for e in (-1, 1)]; lathe([(1e-5, 0), (.050, 0), (.055, .008), (.055, .034), (.045, .042), (1e-5, .042)], s, (x, 0, Z + .735), n=24); box((.075, .012, .006), i, (x, 0, Z + .778), (0, 0, q * .8), .001)
    [box((.10, .02, .05), c, (-.86 + q * .34, -.192, Z - .34), b=.012) for q in range(6)]; bolts([(x, -.19, z) for x in (-.90, .93) for z in (Z + .64, Z - .34)], .026, s, (PI / 2, 0, 0))
    box((1.70, .52, .08), i, (0, 0, .78), b=.015); [lathe([(1e-5, 0), (.07, 0), (.07, .02), (.045, .05), (.035, .30), (.05, .34), (.05, .38), (.035, .42), (.042, .74), (1e-5, .74)], i, (x, y, 0), n=20) for x in (-.72, .72) for y in (-.18, .18)]; [box((.14, .30, .10), i, (x, 0, .87), b=.02) for x in (-.6, .6)]; [rod(.018, 1.44, i, (0, y, .20), (0, PI / 2, 0)) for y in (-.18, .18)]
def lockplug():
    """the plug of it: turned copper, bored for the pins, slotted for the pick"""
    c, d = paint((.62, .27, .12), (.30, .12, .05), .05, .3, .3), paint((.10, .05, .03), (.06, .03, .02), .05, .7); lathe([(1e-5, -.88), (.115, -.88), (.125, -.87), (.125, -.80), (.110, -.79), (.110, .86), (.10, .87), (1e-5, .87)], c, (0, 0, 0), (0, PI / 2, 0), 36); box((1.60, .012, .055), d, (-.05, -.108, -.02), b=.002); [rod(.040, .012, d, (-.67 + q * .28, 0, .108)) for q in range(6)]

def make(name):
    OBJ.clear(); globals()[name](); return [o for o in OBJ]
