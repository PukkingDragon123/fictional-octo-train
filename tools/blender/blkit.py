"""
Limbo Phobia: the Blender model kit (round 38). Every model script in tools/blender imports this, and
scripts/blenderModels.mjs runs them headless and writes public/models/bl/<name>.glb + src/items/blManifest.ts.

Setup, once: python3.13 -m venv tools/blender/.venv && tools/blender/.venv/bin/pip install bpy==5.3.1
(or point BLENDER_PY at any python that has the bpy module).

The way a model is made here:
  * shapes: skin-modifier tubes (limbs, necks, fingers), sculpted quad-spheres (bodies, skulls), lathes, extruded
    profiles; booleans and bevels for hard surfaces; organic pieces of one surface are FUSED (joined, voxel
    remeshed into one watertight skin, smoothed, decimated), so there are no seams, no floating bits, no faces
    lying on faces;
  * displacement written per vertex from Python (ribs, wrinkles, warts, grooves, dents);
  * colour is painted per vertex from Python ('col', plus 'col2' for what edge wear reveals), then the shader adds
    texel noise, wet flecks, edge wear (pointiness) and ambient occlusion, and Cycles BAKES all of it into one
    albedo image over a packed UV layout: the game lights it itself, through its own pixel pipeline;
  * export: one GLB, one mesh per object, named for the rig part it goes in, in that part's own frame.

Every number in a model script is in GAME space (x right, y up, +z forward); V() turns it into Blender's
(x, -z, y), which the glTF exporter turns back into the game's.
"""
import bpy, bmesh, math, sys, os, json, random
import numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
import addon_utils

# ------------------------------------------------------------------------------------------------ run arguments
def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    o = {'out': None, 'meta': None}
    for i in range(0, len(a) - 1, 2):
        o[a[i].lstrip('-')] = a[i + 1]
    return o

def reset(samples=24):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable('cycles', default_set=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.seed = 7
    sc.render.bake.margin = 16
    random.seed(1); np.random.seed(1)

# ------------------------------------------------------------------------------------------------ colour
def srgb(h):
    return ((h >> 16) & 255) / 255.0, ((h >> 8) & 255) / 255.0, (h & 255) / 255.0

def hexmix(a, b, t):
    """mix two hex colours (sRGB 0..1 arrays out); t may be an array"""
    A = np.array(srgb(a)); B = np.array(srgb(b))
    t = np.asarray(t, dtype=float)
    return A + (B - A) * t[..., None] if t.ndim else A + (B - A) * t

def C(h, n=None):
    """a hex colour as an sRGB row (or n rows)"""
    c = np.array(srgb(h))
    return c if n is None else np.tile(c, (n, 1))

def smooth(e0, e1, x):
    t = np.clip((np.asarray(x, dtype=float) - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

# ------------------------------------------------------------------------------------------------ geometry basics
def V(x, y, z):
    return Vector((x, -z, y))

def link(ob):
    bpy.context.collection.objects.link(ob)
    return ob

def activate(ob, also=()):
    for o in bpy.context.scene.objects:
        if o is not None: o.select_set(False)
    for o in [ob, *also]:
        o.select_set(True)
    bpy.context.view_layer.objects.active = ob

def obj(name, verts=(), faces=(), edges=()):
    me = bpy.data.meshes.new(name)
    me.from_pydata([V(*v) for v in verts], list(edges), list(faces))
    me.update()
    return link(bpy.data.objects.new(name, me))

def get_co(ob):
    n = len(ob.data.vertices)
    a = np.empty(n * 3); ob.data.vertices.foreach_get('co', a); a = a.reshape(-1, 3)
    return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)

def set_co(ob, g):
    g = np.asarray(g, dtype=float)
    a = np.stack([g[:, 0], -g[:, 2], g[:, 1]], 1).ravel()
    ob.data.vertices.foreach_set('co', a)
    ob.data.update()

def get_nor(ob):
    n = len(ob.data.vertices)
    a = np.empty(n * 3); ob.data.vertices.foreach_get('normal', a); a = a.reshape(-1, 3)
    return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)

def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)

# game-space 4x4 transforms, composed left to right like the ModelBuilder stack
def T(x=0, y=0, z=0):
    m = np.eye(4); m[:3, 3] = (x, y, z); return m
def S(x=1, y=None, z=None):
    m = np.eye(4); m[0, 0] = x; m[1, 1] = x if y is None else y; m[2, 2] = x if z is None else z; return m
def RX(a):
    c, s = math.cos(a), math.sin(a); m = np.eye(4); m[1, 1] = c; m[1, 2] = -s; m[2, 1] = s; m[2, 2] = c; return m
def RY(a):
    c, s = math.cos(a), math.sin(a); m = np.eye(4); m[0, 0] = c; m[0, 2] = s; m[2, 0] = -s; m[2, 2] = c; return m
def RZ(a):
    c, s = math.cos(a), math.sin(a); m = np.eye(4); m[0, 0] = c; m[0, 1] = -s; m[1, 0] = s; m[1, 1] = c; return m
def M(*ms):
    r = np.eye(4)
    for m in ms:
        r = r @ m
    return r
def look(d, up=(0, 1, 0)):
    """a rotation taking +y onto direction d (game space)"""
    d = np.asarray(d, float); d = d / np.linalg.norm(d)
    y = np.array([0, 1.0, 0])
    v = np.cross(y, d); s = np.linalg.norm(v); c = float(np.dot(y, d))
    m = np.eye(4)
    if s < 1e-8:
        if c < 0: m[1, 1] = -1; m[0, 0] = -1
        return m
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    m[:3, :3] = np.eye(3) + k + k @ k * ((1 - c) / (s * s))
    return m

def xform(ob, m):
    g = get_co(ob)
    h = np.c_[g, np.ones(len(g))] @ np.asarray(m).T
    set_co(ob, h[:, :3])
    if np.linalg.det(np.asarray(m)[:3, :3]) < 0:
        flip(ob)
    return ob

def flip(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free(); ob.data.update()

def recalc(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free(); ob.data.update()

def copy(ob, name=None):
    o = ob.copy(); o.data = ob.data.copy(); o.name = name or ob.name + '_c'
    return link(o)

def join(objs, name):
    objs = [o for o in objs if o is not None]
    activate(objs[0], objs[1:])
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name; ob.data.name = name
    return ob

def delete(ob):
    bpy.data.objects.remove(ob, do_unlink=True)

def apply_mods(ob):
    activate(ob)
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    return ob

# ------------------------------------------------------------------------------------------------ primitives
def quadsphere(name, n=16):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n, use_grid_fill=True)
    for v in bm.verts:
        v.co = v.co.normalized()
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return link(bpy.data.objects.new(name, me))

def blob(name, fn, n=16):
    """a sculpted body: fn(x, y, z) gets the unit sphere (game axes, numpy arrays) and returns the new x, y, z"""
    ob = quadsphere(name, n)
    g = get_co(ob)
    x, y, z = fn(g[:, 0].copy(), g[:, 1].copy(), g[:, 2].copy())
    set_co(ob, np.stack([x, y, z], 1))
    recalc(ob)
    return ob

def ellipsoid(name, c, r, m=None, n=10):
    ob = blob(name, lambda x, y, z: (x * r[0], y * r[1], z * r[2]), n)
    xform(ob, M(T(*c), m if m is not None else np.eye(4)))
    return ob

def catmull(pts, n):
    """n points along a Catmull-Rom curve through pts (and the parameter of each, 0..1)"""
    P = [np.asarray(p, float) for p in pts]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    seg = len(pts) - 1
    out, ts = [], []
    for i in range(n):
        t = i / (n - 1) * seg; k = min(seg - 1, int(t)); u = t - k
        p0, p1, p2, p3 = P[k], P[k + 1], P[k + 2], P[k + 3]
        q = 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)
        out.append(q); ts.append(i / (n - 1))
    return out, ts

def interp(vals, t):
    """a value along a list of keys (evenly spaced), at t in 0..1"""
    k = len(vals) - 1
    f = min(k - 1e-9, max(0.0, t * k)); i = int(f); u = f - i
    a, b = vals[i], vals[min(k, i + 1)]
    if isinstance(a, (tuple, list)):
        return tuple(a[j] + (b[j] - a[j]) * u for j in range(len(a)))
    return a + (b - a) * u

def skin_tube(name, pts, radii, sub=2, step=None, n=None):
    """a limb by the skin modifier: a chain through pts (Catmull-Rom), radius keys (r or (rx, ry)) along it"""
    L = sum(np.linalg.norm(np.subtract(pts[i + 1], pts[i])) for i in range(len(pts) - 1))
    rmin = min((r if not isinstance(r, (tuple, list)) else min(r)) for r in radii)
    if n is None:
        n = max(3, int(L / (step or max(0.004, rmin * 0.9))) + 1)
    P, ts = catmull(pts, n)
    me = bpy.data.meshes.new(name)
    me.from_pydata([V(*p) for p in P], [(i, i + 1) for i in range(n - 1)], [])
    ob = link(bpy.data.objects.new(name, me))
    sk = ob.modifiers.new('skin', 'SKIN')
    sk.use_smooth_shade = True
    sk.branch_smoothing = 0.5
    for i, t in enumerate(ts):
        r = interp(radii, t)
        rr = (r, r) if not isinstance(r, tuple) else r
        sv = ob.data.skin_vertices[0].data[i]
        sv.radius = rr
        sv.use_root = (i == 0)
    if sub:
        s = ob.modifiers.new('sub', 'SUBSURF'); s.levels = sub; s.render_levels = sub
    apply_mods(ob)
    return ob

def skin_tree(name, verts, edges, radii, sub=2):
    """a branching skin (verts, edges, radius per vertex): fingers off a palm, toes off a foot"""
    me = bpy.data.meshes.new(name)
    me.from_pydata([V(*p) for p in verts], edges, [])
    ob = link(bpy.data.objects.new(name, me))
    sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True; sk.branch_smoothing = 0.8
    for i, r in enumerate(radii):
        sv = ob.data.skin_vertices[0].data[i]
        sv.radius = (r, r) if not isinstance(r, (tuple, list)) else tuple(r)
        sv.use_root = (i == 0)
    if sub:
        s = ob.modifiers.new('sub', 'SUBSURF'); s.levels = sub
    apply_mods(ob)
    return ob

def sweep(name, pts, prof, n=48, up=(0, 1, 0), caps=True, path=None):
    """
    a profile swept along a curve: pts (Catmull-Rom through them, n rings) or path (exact points); prof(t) gives the
    ring at t (0..1) as [(a, b), ...]: a along the side axis, b along up (each ring the same count)
    """
    P = [np.asarray(p, float) for p in path] if path is not None else [np.asarray(p, float) for p in catmull(pts, n)[0]]
    n = len(P)
    verts, faces = [], []
    upv = np.asarray(up, float)
    rings = []
    for i in range(n):
        t = i / (n - 1)
        d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]); d /= np.linalg.norm(d)
        u = upv - d * np.dot(upv, d); u /= np.linalg.norm(u)
        w = np.cross(d, u)
        ring = []
        for (a, b) in prof(t):
            ring.append(len(verts)); verts.append(tuple(P[i] + w * a + u * b))
        rings.append(ring)
    k = len(rings[0])
    for A, B in zip(rings, rings[1:]):
        for j in range(k):
            faces.append((A[j], A[(j + 1) % k], B[(j + 1) % k], B[j]))
    if caps:
        for R, rev in ((rings[0], True), (rings[-1], False)):
            c = np.mean([verts[j] for j in R], 0); ci = len(verts); verts.append(tuple(c))
            for j in range(k):
                f = (R[j], R[(j + 1) % k], ci)
                faces.append(f[::-1] if rev else f)
    ob = obj(name, verts, faces)
    recalc(ob)
    return ob

def grid_mesh(name, rows, close_u=False, close_v=False, cap=False):
    """a quad mesh from rows of points (rows[i][j] game-space): j runs across, i along; optional wrap / caps"""
    nr, nc = len(rows), len(rows[0])
    verts = [tuple(p) for r in rows for p in r]
    faces = []
    for i in range(nr - 1 + (1 if close_v else 0)):
        for j in range(nc - 1 + (1 if close_u else 0)):
            a = i * nc + j; b = i * nc + (j + 1) % nc; c = ((i + 1) % nr) * nc + (j + 1) % nc; d = ((i + 1) % nr) * nc + j
            faces.append((a, b, c, d))
    if cap and close_u:
        for i, rev in ((0, True), (nr - 1, False)):
            ci = len(verts); verts.append(tuple(np.mean([rows[i][j] for j in range(nc)], 0)))
            for j in range(nc):
                f = (i * nc + j, i * nc + (j + 1) % nc, ci)
                faces.append(f[::-1] if rev else f)
    ob = obj(name, verts, faces)
    recalc(ob)
    return ob

def rounded_poly(nsides, r, corner=0.15, per=3, rot=0.0):
    """a regular polygon (r to the flats) with rounded corners, as (a, b) points: a hex bar's section"""
    R = r / math.cos(math.pi / nsides)
    out = []
    for k in range(nsides):
        ac = rot + (k + 0.5) / nsides * math.pi * 2 - math.pi / 2
        cx, cy = math.cos(ac) * (R - corner * R / (1 + 1e-9)), math.sin(ac) * (R - corner * R)
        rr = corner * R * math.cos(math.pi / nsides)
        for j in range(per):
            a = ac - math.pi / nsides + (j + 0.5) / per * (2 * math.pi / nsides)
            out.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    return out

def lathe(name, prof, segs=24, m=None):
    """a turned shape round +y: prof is [(r, y), ...] from the bottom; rings of segs; capped where r = 0"""
    verts, faces = [], []
    rings = []
    for (r, y) in prof:
        if r <= 1e-6:
            rings.append([len(verts)]); verts.append((0, y, 0))
        else:
            ring = []
            for k in range(segs):
                a = k / segs * math.pi * 2
                ring.append(len(verts)); verts.append((math.cos(a) * r, y, math.sin(a) * r))
            rings.append(ring)
    for A, B in zip(rings, rings[1:]):
        if len(A) == 1 and len(B) == 1: continue
        if len(A) == 1:
            for k in range(segs): faces.append((A[0], B[(k + 1) % segs], B[k]))
        elif len(B) == 1:
            for k in range(segs): faces.append((A[k], A[(k + 1) % segs], B[0]))
        else:
            for k in range(segs): faces.append((A[k], A[(k + 1) % segs], B[(k + 1) % segs], B[k]))
    ob = obj(name, verts, faces)
    recalc(ob)
    if m is not None: xform(ob, m)
    return ob

def extrude(name, outline, depth, m=None, bevel=0.0, segs=2):
    """a flat profile (x, z points, counter-clockwise from above) stood up depth tall along +y, from y = 0"""
    bm = bmesh.new()
    vs = [bm.verts.new(V(p[0], 0, p[1])) for p in outline]
    f = bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm, faces=[f])
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    top = [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]
    for v in top: v.co.z += depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me))
    if bevel > 0: bevel_mod(ob, bevel, segs)
    if m is not None: xform(ob, m)
    return ob

def box(name, c, s, m=None, bevel=0.0, segs=2):
    hx, hy, hz = s[0] / 2, s[1] / 2, s[2] / 2
    vs = [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz), (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]
    fs = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (0, 4, 7, 3)]
    ob = obj(name, vs, fs); recalc(ob)
    if bevel > 0: bevel_mod(ob, bevel, segs)
    xform(ob, M(T(*c), m if m is not None else np.eye(4)))
    return ob

def cyl(name, c, r, h, segs=16, m=None, bevel=0.0, axis='y', r2=None):
    """a cylinder centred on c along its axis (y, or x / z)"""
    ob = lathe(name, [(0, -h / 2), (r, -h / 2), (r2 if r2 is not None else r, h / 2), (0, h / 2)], segs)
    if bevel > 0: bevel_mod(ob, bevel, 2, angle=0.5)
    rot = np.eye(4) if axis == 'y' else (RZ(-math.pi / 2) if axis == 'x' else RX(math.pi / 2))
    xform(ob, M(T(*c), m if m is not None else np.eye(4), rot))
    return ob

# ------------------------------------------------------------------------------------------------ modifiers
def bevel_mod(ob, w, segs=2, angle=0.6, clamp=True):
    b = ob.modifiers.new('bev', 'BEVEL')
    b.width = w; b.segments = segs; b.limit_method = 'ANGLE'; b.angle_limit = angle
    b.use_clamp_overlap = clamp; b.harden_normals = False
    apply_mods(ob)
    return ob

def subsurf(ob, levels=1):
    s = ob.modifiers.new('sub', 'SUBSURF'); s.levels = levels; s.render_levels = levels
    return apply_mods(ob)

def boolean(ob, cutter, op='DIFFERENCE', keep=False):
    b = ob.modifiers.new('bool', 'BOOLEAN'); b.operation = op; b.object = cutter; b.solver = 'EXACT'
    apply_mods(ob)
    if not keep: delete(cutter)
    return ob

def solidify(ob, t, offset=0.0):
    s = ob.modifiers.new('sol', 'SOLIDIFY'); s.thickness = t; s.offset = offset; s.use_even_offset = True
    return apply_mods(ob)

def remesh(ob, voxel):
    r = ob.modifiers.new('rm', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.adaptivity = 0.0
    return apply_mods(ob)

def relax(ob, factor=0.5, it=2):
    s = ob.modifiers.new('sm', 'SMOOTH'); s.factor = factor; s.iterations = it
    return apply_mods(ob)

def decimate(ob, target):
    t = tris(ob)
    if t > target:
        d = ob.modifiers.new('dec', 'DECIMATE'); d.ratio = target / t; d.use_collapse_triangulate = True
        apply_mods(ob)
    return ob

def fuse(objs, name, voxel, target=None, smooth_it=2):
    """one watertight surface out of overlapping pieces (voxel remesh), relaxed, then cut down to target tris"""
    ob = join(objs, name)
    remesh(ob, voxel)
    if smooth_it: relax(ob, 0.5, smooth_it)
    if target: decimate(ob, target)
    return ob

def cut(ob, planes):
    """slice the surface along planes [(point, normal), ...] in game space: edges where a colour or a part changes"""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for (p, n) in planes:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=V(*p), plane_no=V(*n), dist=1e-6)
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    return ob

def inset_faces(ob, pick, thickness, depth=0.0):
    """inset the faces pick(centre, normal) selects (a panel border); depth > 0 raises the new inner panel"""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    fs = []
    for f in bm.faces:
        c = f.calc_center_median(); nn = f.normal
        if pick(np.array([c.x, c.z, -c.y]), np.array([nn.x, nn.z, -nn.y])): fs.append(f)
    for f in fs:
        bmesh.ops.inset_individual(bm, faces=[f], thickness=thickness, depth=depth, use_even_offset=True)
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    return ob

def displace(ob, fn):
    """move each vertex along its normal by fn(co, nor) (game space, numpy)"""
    g = get_co(ob); n = get_nor(ob)
    d = np.asarray(fn(g, n), dtype=float)
    set_co(ob, g + n * d[:, None])
    return ob

def warp(ob, fn):
    """move each vertex to fn(co) (game space)"""
    g = get_co(ob)
    set_co(ob, np.asarray(fn(g), dtype=float))
    return ob

def nz(g, scale, seed=0, octaves=1):
    """mathutils noise per point (-1..1 roughly), game-space points scaled"""
    out = np.empty(len(g))
    off = Vector((seed * 17.3, seed * 5.1, seed * 11.7))
    for i, p in enumerate(g):
        q = Vector((p[0] * scale, p[1] * scale, p[2] * scale)) + off
        out[i] = noise.fractal(q, 0.5, 2.0, octaves) if octaves > 1 else noise.noise(q)
    return out

def cells(g, scale, seed=0):
    """voronoi per point: (distance to nearest cell point, second nearest), in scaled units"""
    f1 = np.empty(len(g)); f2 = np.empty(len(g))
    off = Vector((seed * 7.7, seed * 3.3, seed * 9.1))
    for i, p in enumerate(g):
        d, _ = noise.voronoi(Vector((p[0] * scale, p[1] * scale, p[2] * scale)) + off)
        f1[i] = d[0]; f2[i] = d[1]
    return f1, f2

def cavity(ob, rings=2):
    """per vertex: how far it sits in a hollow (+) or on a ridge (-), from its neighbours, along its normal"""
    me = ob.data
    n = len(me.vertices)
    e = np.empty(len(me.edges) * 2, dtype=np.int64); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
    g = get_co(ob); nr = get_nor(ob)
    avg = g.copy()
    for _ in range(rings):
        acc = np.zeros_like(g); cnt = np.zeros(n)
        np.add.at(acc, e[:, 0], avg[e[:, 1]]); np.add.at(acc, e[:, 1], avg[e[:, 0]])
        np.add.at(cnt, e[:, 0], 1); np.add.at(cnt, e[:, 1], 1)
        avg = acc / np.maximum(1, cnt)[:, None]
    return ((avg - g) * nr).sum(1)

def raycast_out(ob, origin, dirs):
    """distance from origin along each direction to the surface of ob (game space); nan where it misses"""
    bvh = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())
    o = V(*origin)
    out = []
    for d in dirs:
        hit = bvh.ray_cast(o, V(*d).normalized())
        out.append(hit[3] if hit[0] is not None else float('nan'))
    return np.array(out)

def shade(ob, sharp=None):
    """smooth shading; edges sharper than `sharp` radians stay hard (split normals in the export)"""
    activate(ob)
    if sharp is not None:
        ob.data.set_sharp_from_angle(angle=sharp)
        bpy.ops.object.shade_smooth(keep_sharp_edges=True)
    else:
        bpy.ops.object.shade_smooth()
    return ob

# ------------------------------------------------------------------------------------------------ paint + bake
def paint(ob, fn, edge=None, per_face=False):
    """
    colour: fn(co, nor) -> sRGB rows; edge (hex or fn) is what wear at the edges reveals. Per vertex (smooth), or
    per_face: every face one colour from its centre and normal (hard-surface regions with crisp borders)
    """
    if per_face:
        me = ob.data
        n = len(me.polygons)
        c = np.empty(n * 3); me.polygons.foreach_get('center', c); c = c.reshape(-1, 3)
        nn = np.empty(n * 3); me.polygons.foreach_get('normal', nn); nn = nn.reshape(-1, 3)
        g = np.stack([c[:, 0], c[:, 2], -c[:, 1]], 1); nr = np.stack([nn[:, 0], nn[:, 2], -nn[:, 1]], 1)
        lp = np.empty(len(me.loops), dtype=np.int32)
        tot = np.empty(n, dtype=np.int32); me.polygons.foreach_get('loop_total', tot)
        lp = np.repeat(np.arange(n), tot)                       # the face of each corner (loops are in face order)
        dom = 'CORNER'
    else:
        g = get_co(ob); nr = get_nor(ob); lp = None; dom = 'POINT'
    col = np.clip(np.asarray(fn(g, nr), dtype=float).reshape(-1, 3), 0, 1)
    if len(col) == 1: col = np.tile(col, (len(g), 1))
    e = col if edge is None else (np.asarray(edge(g, nr), dtype=float).reshape(-1, 3) if callable(edge) else np.tile(np.array(srgb(edge)), (len(g), 1)))
    if lp is not None: col, e = col[lp], e[lp]
    _attr(ob, 'col', col, dom)
    _attr(ob, 'col2', np.clip(e, 0, 1), dom)
    return ob

def _attr(ob, name, c, domain='POINT'):
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    me = ob.data
    if name in me.attributes: me.attributes.remove(me.attributes[name])
    a = me.attributes.new(name=name, type='FLOAT_COLOR', domain=domain)
    a.data.foreach_set('color', np.c_[lin, np.ones(len(lin))].ravel())

# the game's surface classes for the close-up look (src/items/itemLook.ts SURF_NAMES)
SURF = {'matte': 0, 'steel': 1, 'paint': 2, 'plastic': 3, 'rubber': 4, 'cloth': 5, 'leather': 6, 'paper': 7, 'wood': 8, 'glass': 9,
        'wet': 10, 'organic': 11, 'ceramic': 12, 'glow': 13, 'rust': 14, 'liquid': 15}

def material(name, grain=(60.0, 0.12), ao=(0.03, 0.55), fleck=None, wear=None, decal=None, gloss=0.0, cav=0.0, surf='matte', weave=None, streak=None):
    """
    the bake material: the painted colour, a texel grain (scale per metre, amount), ambient occlusion (distance,
    amount), optional wet flecks (scale, threshold, amount, hex), edge wear (pointiness lo, hi, amount: mixes in
    'col2'), a decal image over a 'decal' uv map, cav: convex ridges lighten by this much
    """
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; Lk = nt.links
    for x in list(N): N.remove(x)
    def node(t, **kw):
        x = N.new(t)
        for k, v in kw.items(): setattr(x, k, v)
        return x
    def vm(op, a, b=None, s=None):
        x = node('ShaderNodeVectorMath', operation=op)
        for i, v in enumerate([a, b]):
            if v is None: continue
            if hasattr(v, 'is_linked') or hasattr(v, 'links'): Lk.new(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        if s is not None:
            if hasattr(s, 'links') or hasattr(s, 'is_linked'): Lk.new(s, x.inputs['Scale'])
            else: x.inputs['Scale'].default_value = s
        return x.outputs[0]
    def mr(v, lo, hi, a=0.0, b=1.0):
        x = node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        Lk.new(v, x.inputs['Value']); x.inputs['From Min'].default_value = lo; x.inputs['From Max'].default_value = hi
        x.inputs['To Min'].default_value = a; x.inputs['To Max'].default_value = b
        return x.outputs[0]
    def lerp(a, b, t):
        return vm('ADD', a, vm('SCALE', vm('SUBTRACT', b, a), s=t))
    tc = node('ShaderNodeTexCoord')
    col = node('ShaderNodeAttribute', attribute_name='col').outputs['Color']
    col2 = node('ShaderNodeAttribute', attribute_name='col2').outputs['Color']
    c = col
    geo = node('ShaderNodeNewGeometry')
    if wear:
        lo, hi, amt = wear
        e = mr(geo.outputs['Pointiness'], lo, hi, 0.0, amt)
        # break the worn edge up so it reads as chips, not a clean line
        wn = node('ShaderNodeTexNoise'); Lk.new(tc.outputs['Object'], wn.inputs['Vector']); wn.inputs['Scale'].default_value = grain[0] * 0.4; wn.inputs['Detail'].default_value = 4
        e2 = node('ShaderNodeMath', operation='MULTIPLY'); Lk.new(e, e2.inputs[0]); Lk.new(mr(wn.outputs['Fac'], 0.42, 0.58, 0.2, 1.6), e2.inputs[1])
        e3 = node('ShaderNodeMath', operation='MINIMUM'); Lk.new(e2.outputs[0], e3.inputs[0]); e3.inputs[1].default_value = 1.0
        c = lerp(c, col2, e3.outputs[0])
    if decal is not None:
        uv = node('ShaderNodeUVMap', uv_map='decal')
        im = node('ShaderNodeTexImage', image=decal, interpolation='Closest', extension='CLIP')
        Lk.new(uv.outputs['UV'], im.inputs['Vector'])
        c = lerp(c, im.outputs['Color'], im.outputs['Alpha'])
    if cav:
        c = lerp(c, vm('SCALE', c, s=1.0 + cav * 2), mr(geo.outputs['Pointiness'], 0.5, 0.6, 0.0, 0.5))
    if streak:
        # wood grain: noise stretched along one axis of the game ('x', 'y' up or 'z'), so it runs in long fibres
        ax, along, across, amt = streak
        mp = node('ShaderNodeMapping'); Lk.new(tc.outputs['Object'], mp.inputs['Vector'])
        bi = {'x': 0, 'y': 2, 'z': 1}[ax]
        sv = [across, across, across]; sv[bi] = along
        mp.inputs['Scale'].default_value = sv
        n1 = node('ShaderNodeTexNoise'); Lk.new(mp.outputs[0], n1.inputs['Vector'])
        n1.inputs['Scale'].default_value = 1.0; n1.inputs['Detail'].default_value = 8; n1.inputs['Roughness'].default_value = 0.62
        c = vm('SCALE', c, s=mr(n1.outputs['Fac'], 0.3, 0.7, 1.0 - amt, 1.0 + amt * 0.7))
    if weave:
        # a plain weave in the object's (Blender) x-y plane: threads one way and the other, period in metres
        per, amt = weave
        th = []
        for d in ('X', 'Y'):
            w = node('ShaderNodeTexWave', wave_type='BANDS', bands_direction=d, wave_profile='SIN')
            Lk.new(tc.outputs['Object'], w.inputs['Vector']); w.inputs['Scale'].default_value = 0.6283 / per
            w.inputs['Distortion'].default_value = 0.6; w.inputs['Detail'].default_value = 1.0
            th.append(w.outputs['Fac'])
        sm = node('ShaderNodeMath', operation='MULTIPLY'); Lk.new(th[0], sm.inputs[0]); Lk.new(th[1], sm.inputs[1])
        ad = node('ShaderNodeMath', operation='ADD'); Lk.new(th[0], ad.inputs[0]); Lk.new(th[1], ad.inputs[1])
        mx = node('ShaderNodeMath', operation='ADD'); Lk.new(ad.outputs[0], mx.inputs[0]); Lk.new(sm.outputs[0], mx.inputs[1])
        c = vm('SCALE', c, s=mr(mx.outputs[0], 0.0, 3.0, 1.0 - amt, 1.0 + amt * 0.6))
    if grain and grain[1] > 0:
        g = node('ShaderNodeTexNoise'); Lk.new(tc.outputs['Object'], g.inputs['Vector'])
        g.inputs['Scale'].default_value = grain[0]; g.inputs['Detail'].default_value = 6; g.inputs['Roughness'].default_value = 0.6
        f = mr(g.outputs['Fac'], 0.25, 0.75, 1.0 - grain[1], 1.0 + grain[1])
        c = vm('SCALE', c, s=f)
    if fleck:
        sc, thr, amt, h = fleck
        fn = node('ShaderNodeTexNoise'); Lk.new(tc.outputs['Object'], fn.inputs['Vector']); fn.inputs['Scale'].default_value = sc; fn.inputs['Detail'].default_value = 2
        k = mr(fn.outputs['Fac'], thr, thr + 0.03, 0.0, amt)
        r, gg, b = srgb(h)
        c = lerp(c, (r ** 2.2, gg ** 2.2, b ** 2.2), k)
    if ao and ao[1] > 0:
        a = node('ShaderNodeAmbientOcclusion', samples=16, only_local=True); a.inputs['Distance'].default_value = ao[0]
        k = mr(a.outputs['AO'], 0.0, 1.0, 1.0 - ao[1], 1.0)
        c = vm('SCALE', c, s=k)
    em = node('ShaderNodeEmission'); Lk.new(c, em.inputs['Color']); em.inputs['Strength'].default_value = 1.0
    out = node('ShaderNodeOutputMaterial'); Lk.new(em.outputs[0], out.inputs['Surface'])
    m['gloss'] = gloss
    m['surf_'] = SURF[surf]
    return m

def assign(ob, mats, fn):
    """several materials on one object: fn(face centres, face normals) gives each face's index into mats"""
    ob.data.materials.clear()
    for m in mats: ob.data.materials.append(m)
    me = ob.data
    n = len(me.polygons)
    c = np.empty(n * 3); me.polygons.foreach_get('center', c); c = c.reshape(-1, 3)
    nn = np.empty(n * 3); me.polygons.foreach_get('normal', nn); nn = nn.reshape(-1, 3)
    g = np.stack([c[:, 0], c[:, 2], -c[:, 1]], 1); gn = np.stack([nn[:, 0], nn[:, 2], -nn[:, 1]], 1)
    idx = np.asarray(fn(g, gn), dtype=np.int32)
    me.polygons.foreach_set('material_index', np.clip(idx, 0, len(mats) - 1))
    return ob

def nearest_param(g, path):
    """for each point, the index (0..1) of the nearest of the path's points"""
    P = np.asarray(path, float)
    d = ((g[:, None, :] - P[None, :, :]) ** 2).sum(2)
    return d.argmin(1) / (len(P) - 1)

def ground(objs):
    """sit the model on y = 0, centred on x and z (the item frame)"""
    lo, hi = bounds(objs)
    c = (lo + hi) / 2
    for o in objs: xform(o, T(-c[0], -lo[1], -c[2]))

def give(ob, mat):
    ob.data.materials.clear(); ob.data.materials.append(mat)
    return ob

def unwrap(objs, margin=0.004, angle=60, density=None):
    """
    each object unwrapped and packed on its own, then given its own square of the image (sized by its surface
    area), so islands of different parts never sit side by side: when the game shrinks the image into its atlas,
    a part's colour can only bleed into more of the same part
    """
    for o in objs:
        if not o.data.uv_layers.get('UVMap'):
            o.data.uv_layers.new(name='UVMap')
        o.data.uv_layers.active = o.data.uv_layers['UVMap']
    areas = []
    for o in objs:
        activate(o)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin * 2, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.uv.average_islands_scale()
        bpy.ops.uv.pack_islands(margin=margin * 2, rotate=True)
        bpy.ops.object.mode_set(mode='OBJECT')
        areas.append(max(1e-8, sum(p.area for p in o.data.polygons)))
    # squares of side ~ sqrt(area), shelf-packed into the unit square; the largest scale that fits
    side = [math.sqrt(a) * (density or {}).get(o.name, 1.0) for a, o in zip(areas, objs)]
    order = sorted(range(len(objs)), key=lambda i: -side[i])
    gap = margin * 1.5
    def place(k):
        x = y = 0.0; shelf = 0.0; out = {}
        for i in order:
            w = side[i] * k
            if w > 1: return None
            if x + w > 1 + 1e-9:
                x = 0.0; y += shelf + gap; shelf = 0.0
            if y + w > 1 + 1e-9: return None
            out[i] = (x, y, w); x += w + gap; shelf = max(shelf, w)
        return out
    lo, hi = 0.0, 1.0 / max(side)
    best = place(lo) or {i: (0.0, 0.0, 0.0) for i in order}
    for _ in range(40):
        mid = (lo + hi) / 2
        r = place(mid)
        if r: best, lo = r, mid
        else: hi = mid
    for i, o in enumerate(objs):
        x, y, w = best[i]
        uv = o.data.uv_layers['UVMap']
        a = np.empty(len(uv.data) * 2); uv.data.foreach_get('uv', a); a = a.reshape(-1, 2)
        a = a * w + [x, y]
        uv.data.foreach_set('uv', a.ravel())
    activate(objs[0], objs[1:])

def bake(objs, size, name='bake'):
    img = bpy.data.images.new(name, size, size, alpha=False)
    img.colorspace_settings.name = 'sRGB'
    seen = set()
    for o in objs:
        for m in o.data.materials:
            if m is None or m.name in seen: continue
            seen.add(m.name)
            tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img
            m.node_tree.nodes.active = tn
    activate(objs[0], objs[1:])
    bpy.ops.object.bake(type='EMIT', margin=16, use_clear=True)
    img.pack()
    return img

def finalize(objs, img, name):
    """the baked image on every object: one material per surface class (all the same image), so the game knows
    which triangles are steel and which are paint for its close-up look"""
    finals = {}
    def final(surf, dbl):
        # closed meshes are one-sided (the game would otherwise add every triangle again, facing in); a mesh with open
        # edges (a sheet, a torn rim) gets the glTF double-sided flag and the game gives it real back faces
        k = (surf, dbl)
        if k not in finals:
            m = bpy.data.materials.new(f'{name}_{surf}' + ('d' if dbl else '')); m.use_nodes = True
            m.use_backface_culling = not dbl
            nt = m.node_tree
            bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
            tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img
            nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
            m['surf'] = surf
            finals[k] = m
        return finals[k]
    for o in objs:
        # round 39: per island, not per object: only the pieces that have open edges are double-sided, so one
        # open sheet joined into a model no longer doubles every closed piece with it
        bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
        fd = np.zeros(len(bm.faces), dtype=bool); seen = np.zeros(len(bm.faces), dtype=bool)
        for f0 in bm.faces:
            if seen[f0.index]: continue
            isl, stack, open_ = [], [f0], False
            seen[f0.index] = True
            while stack:
                f = stack.pop(); isl.append(f.index)
                for e in f.edges:
                    if e.is_boundary: open_ = True
                    for f2 in e.link_faces:
                        if not seen[f2.index]: seen[f2.index] = True; stack.append(f2)
            if open_: fd[isl] = True
        bm.free()
        old = [int(m.get('surf_', 0)) if m else 0 for m in o.data.materials]
        idx = np.zeros(len(o.data.polygons), dtype=np.int32)
        o.data.polygons.foreach_get('material_index', idx)
        fs = np.array([old[i] if i < len(old) else 0 for i in np.clip(idx, 0, max(0, len(old) - 1))] if old else [0] * len(idx), dtype=np.int32)
        keys = sorted(set(zip(fs.tolist(), fd.tolist()))) or [(0, False)]
        o.data.materials.clear()
        for (sf, d) in keys: o.data.materials.append(final(sf, d))
        kid = {k: i for i, k in enumerate(keys)}
        o.data.polygons.foreach_set('material_index', np.array([kid[(a, b)] for a, b in zip(fs.tolist(), fd.tolist())], dtype=np.int32))
        for nm in ('col', 'col2'):
            if nm in o.data.attributes: o.data.attributes.remove(o.data.attributes[nm])
        for uv in [u for u in o.data.uv_layers if u.name != 'UVMap']:
            o.data.uv_layers.remove(uv)
    return list(finals.values())

def bounds(objs):
    g = np.concatenate([get_co(o) for o in objs])
    return g.min(0), g.max(0)

def export(objs, tex, extra=None, jpeg=False):
    """write the GLB (one mesh per object, by name) and the meta the runner turns into the manifest"""
    a = args()
    out = a['out']
    activate(objs[0], objs[1:])
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_animations=False, export_materials='EXPORT', export_image_format='JPEG' if jpeg else 'AUTO', export_jpeg_quality=92,
                              export_vertex_color='NONE', export_extras=True, export_cameras=False, export_lights=False)
    lo, hi = bounds(objs)
    meta = {'parts': {o.name: tris(o) for o in objs}, 'tris': sum(tris(o) for o in objs),
            'size': [round(float(v), 4) for v in (hi - lo)], 'min': [round(float(v), 4) for v in lo], 'tex': tex}
    if extra: meta.update(extra)
    if a['meta']:
        with open(a['meta'], 'w') as f: json.dump(meta, f)
    print('[blkit] wrote', out, meta['tris'], 'tris', meta['size'])

def check_spikes(objs, frac=0.45):
    """refuse a mesh with an edge longer than frac of its own largest extent: a folded inset, a bad boolean or a
    stray vertex shows as one long sliver, which a shot can miss at one angle but a player will not"""
    bad = []
    for o in objs:
        g = get_co(o)
        if len(o.data.edges) == 0: continue
        ev = np.array([e.vertices[:] for e in o.data.edges])
        L = np.linalg.norm(g[ev[:, 0]] - g[ev[:, 1]], axis=1)
        ext = float((g.max(0) - g.min(0)).max())
        i = int(L.argmax())
        if L[i] > frac * ext:
            bad.append('%s: edge %.4f of extent %.4f at %s' % (o.name, L[i], ext, np.round(g[ev[i, 0]], 4)))
    if bad:
        raise RuntimeError('[blkit] spike edges: ' + '; '.join(bad))

def finish(objs, size, tex, name, jpeg=False, spikes=0.45, angle=66, density=None):
    """check for slivers, unwrap, bake, put the one baked material on, export"""
    for o in objs:
        if not np.isfinite(get_co(o)).all(): raise RuntimeError('[blkit] %s has NaN / inf vertices' % o.name)
    if spikes: check_spikes(objs, spikes)
    for o in objs: activate(o)
    unwrap(objs, angle=angle, density=density)
    img = bake(objs, size, name + '_albedo')
    finalize(objs, img, name)
    export(objs, tex, jpeg=jpeg)

# ------------------------------------------------------------------------------------------------ round 39b helpers
def torus(name, R, r, nu=32, nv=10, c=(0, 0, 0), m=None, fn=None):
    """a ring round +y: tube radius r on a circle of radius R (fn(u, v) -> (dR, dr) varies them: u, v in 0..1)"""
    rows = []
    for i in range(nu):
        u = i / nu; a = u * math.pi * 2
        row = []
        for j in range(nv):
            v = j / nv; b = v * math.pi * 2
            dR, dr = fn(u, v) if fn else (0.0, 0.0)
            rr = r + dr; RR = R + dR
            row.append((math.cos(a) * (RR + math.cos(b) * rr), math.sin(b) * rr, math.sin(a) * (RR + math.cos(b) * rr)))
        rows.append(row)
    ob = grid_mesh(name, rows, close_u=True, close_v=True)
    xform(ob, M(T(*c), m if m is not None else np.eye(4)))
    return ob

def wire(name, pts, r, sides=6, closed=False):
    """a thin round wire through exact points (no smoothing); closed joins the last point to the first"""
    P = [np.asarray(p, float) for p in pts]
    if closed: P = P + [P[0], P[1]]
    prof = lambda t: [(math.cos(a) * r, math.sin(a) * r) for a in np.linspace(0, 2 * math.pi, sides + 1)[:-1]]
    ob = sweep(name, None, prof, path=P, caps=not closed)
    return ob

def subdiv_edges(ob, cuts):
    """split every edge into cuts + 1 (flat: no smoothing), so displacement and paint have vertices to work with"""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    return ob

# ------------------------------------------------------------------------------------------------ round 39b: the pixel look
# The game is pixel art: chunky low-poly forms and small hand-pixelled textures drawn with nearest filtering. finish_pixel
# keeps the detailed model only as a bake source: each part is decimated to a low-poly copy with clear facets, unwrapped,
# baked from its detailed self (supersampled, so every texel is the true average under it), then the image is shrunk to
# the game's texel size (~tpm texels per metre) and quantised the way the code-built pages are painted: colour families
# each drawn from a short hue-shifted ramp (shadows drift cool, lights warm, as gfx/pixel.ts makeRamp), clustered
# dither between steps, a highlight pixel along convex edges and a dark seam pixel in concave ones.

def _hsl(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = np.max(rgb, -1); mn = np.min(rgb, -1); l = (mx + mn) / 2; d = mx - mn
    s = np.where(d < 1e-6, 0, d / np.maximum(1e-6, 1 - np.abs(2 * l - 1)))
    h = np.zeros_like(l)
    m = d > 1e-6
    rr = m & (mx == r); gg = m & (mx == g) & ~rr; bb = m & ~rr & ~gg
    h[rr] = ((g - b)[rr] / d[rr]) % 6; h[gg] = (b - r)[gg] / d[gg] + 2; h[bb] = (r - g)[bb] / d[bb] + 4
    return np.stack([h / 6, np.clip(s, 0, 1), l], -1)

def _rgb(hsl):
    h, s, l = hsl[..., 0] % 1, np.clip(hsl[..., 1], 0, 1), np.clip(hsl[..., 2], 0, 1)
    c = (1 - np.abs(2 * l - 1)) * s; hp = h * 6; x = c * (1 - np.abs(hp % 2 - 1))
    z = np.zeros_like(h); i = np.floor(hp).astype(int) % 6
    r = np.choose(i, [c, x, z, z, x, c]); g = np.choose(i, [x, c, c, x, z, z]); b = np.choose(i, [z, z, x, c, c, x])
    m = l - c / 2
    return np.stack([r + m, g + m, b + m], -1)

def _kmeans(X, k, it=18, seed=3):
    rs = np.random.RandomState(seed)
    C = [X[rs.randint(len(X))]]
    for _ in range(1, k):
        d = np.min(((X[:, None, :] - np.array(C)[None]) ** 2).sum(-1), 1)
        C.append(X[rs.choice(len(X), p=d / d.sum())] if d.sum() > 0 else X[rs.randint(len(X))])
    C = np.array(C)
    for _ in range(it):
        lab = np.argmin(((X[:, None, :] - C[None]) ** 2).sum(-1), 1)
        for j in range(k):
            if (lab == j).any(): C[j] = X[lab == j].mean(0)
    return C

def _clump(w, h, seed):
    """clustered threshold noise (organic 2-3 px clumps, never a checkerboard), -0.5..0.5"""
    rs = np.random.RandomState(seed)
    a = rs.rand(h // 2 + 2, w // 2 + 2)
    a = np.kron(a, np.ones((2, 2)))[:h, :w]
    b = rs.rand(h, w)
    return (a * 0.65 + b * 0.35) - 0.5

def _blur(A, cov, r=1):
    acc = np.zeros_like(A); cnt = np.zeros_like(A)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            acc += np.roll(A * cov, (dy, dx), (0, 1)); cnt += np.roll(cov.astype(float), (dy, dx), (0, 1))
    return np.where(cnt > 0, acc / np.maximum(cnt, 1e-6), A)

def pixel_quantise(rgb, cov, fam=7, levels=5, sat=1.25, dither=0.3, gain=1.5, spread=0.5, smooth=0.75, lblur=1, fblur=2, hue_shift=0.04,
                   sat_shift=0.08, seed=5, keep=None):
    """rgb (h, w, 3) sRGB 0..1, cov (h, w) bool -> (rgb, family, level, ramps). Each colour family gets one ramp drawn
    the way gfx/pixel.ts makeRamp draws them, round its median colour; a texel takes the step its lightness asks for
    (deviation from the median x gain, lightly smoothed so fields stay flat and only real features step), with
    clustered dither at the step boundaries. keep: exact colours texels close to them snap to untouched"""
    h, w, _ = rgb.shape
    HSLi = _hsl(rgb)
    Ls = HSLi[..., 2] * (1 - smooth) + _blur(HSLi[..., 2], cov, lblur) * smooth
    # families are chosen on a softened image, so a colour region is one family and not a speckle of near hues
    rb = rgb.copy()
    for ch in range(3): rb[..., ch] = _blur(rgb[..., ch], cov, fblur)
    X = rgb[cov]; HSL = _hsl(rb)[cov]; LS = Ls[cov]
    feat = np.stack([np.cos(HSL[:, 0] * 2 * np.pi) * HSL[:, 1] * 1.6, np.sin(HSL[:, 0] * 2 * np.pi) * HSL[:, 1] * 1.6,
                     HSL[:, 1] * 0.8, HSL[:, 2] * 0.45], -1)
    sub = feat[np.random.RandomState(seed).choice(len(feat), min(len(feat), 6000), replace=False)]
    C = _kmeans(sub, min(fam, len(sub)))
    lab = np.argmin(((feat[:, None, :] - C[None]) ** 2).sum(-1), 1)
    ramps = []; lvl = np.zeros(len(X), int)
    thr = _clump(w, h, seed)[cov] * dither
    n = levels; mid = (n - 1) / 2
    for j in range(len(C)):
        m = lab == j
        if not m.any(): ramps.append(None); continue
        hh = HSL[m]
        ang = np.arctan2((np.sin(hh[:, 0] * 2 * np.pi) * hh[:, 1]).sum(), (np.cos(hh[:, 0] * 2 * np.pi) * hh[:, 1]).sum()) / (2 * np.pi) % 1
        s0 = min(1.0, float(np.median(hh[:, 1])) * sat)
        l0 = float(np.clip(np.median(LS[m]), 0.12, 0.85))
        dl = LS[m] - l0
        t = dl * gain / (spread * np.where(dl < 0, l0, 1 - l0))
        lvl[m] = np.clip(np.round((t + 1) / 2 * (n - 1) + thr[m]), 0, n - 1).astype(int)
        R = []
        for i in range(n):
            tt = (i - mid) / max(1, mid)
            L = max(0.03, min(0.97, l0 + tt * spread * (l0 if tt < 0 else 1 - l0)))
            tgt = 0.66 if tt < 0 else 0.12
            dh = ((tgt - ang + 1.5) % 1) - 0.5
            hue = ang + np.sign(dh) * abs(tt) * hue_shift
            S = s0 + (-sat_shift * abs(tt) * 0.5 if tt < 0 else sat_shift * tt * 0.3)
            R.append(_rgb(np.array([hue, S, L])))
        ramps.append(np.array(R))
    out = np.zeros_like(X)
    for j, R in enumerate(ramps):
        if R is None: continue
        m = lab == j
        out[m] = R[lvl[m]]
    if keep:
        for kc in keep:
            kc = np.asarray(kc, float); d = np.abs(X - kc).max(-1) < 0.09
            out[d] = kc
    O = rgb.copy(); O[cov] = out
    F = -np.ones((h, w), int); F[cov] = lab
    Lv = -np.ones((h, w), int); Lv[cov] = lvl
    return O, F, Lv, ramps

def _edge_masks(objs, size, thr=0.6):
    """UV-space pixel masks of the convex and the concave hard edges of the low-poly parts"""
    vx = np.zeros((size, size), bool); cc = np.zeros((size, size), bool)
    for o in objs:
        bm = bmesh.new(); bm.from_mesh(o.data); uvl = bm.loops.layers.uv.get('UVMap') or bm.loops.layers.uv.active
        for e in bm.edges:
            if len(e.link_faces) != 2: continue
            try: a = e.calc_face_angle_signed()
            except ValueError: continue
            if abs(a) < thr: continue
            tgt = vx if a > 0 else cc
            for f in e.link_faces:
                ls = [l for l in f.loops if l.vert in e.verts]
                if len(ls) != 2: continue
                p0 = np.array(ls[0][uvl].uv) * size; p1 = np.array(ls[1][uvl].uv) * size
                # pull the line half a texel into its own face so it lands inside the island
                cen = np.mean([np.array(l[uvl].uv) for l in f.loops], 0) * size
                k = int(np.ceil(np.linalg.norm(p1 - p0) * 2)) + 2
                for t in np.linspace(0, 1, k):
                    p = p0 + (p1 - p0) * t
                    d = cen - p; dn = np.linalg.norm(d)
                    if dn > 1e-6: p = p + d / dn * 0.5
                    x, y = int(p[0]), int(p[1])
                    if 0 <= x < size and 0 <= y < size: tgt[y, x] = True
        bm.free()
    return vx, cc

def _dilate(rgb, cov, n=3):
    rgb = rgb.copy(); cov = cov.copy()
    for _ in range(n):
        acc = np.zeros_like(rgb); cnt = np.zeros(cov.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            sc = np.roll(cov, (dy, dx), (0, 1)); sr = np.roll(rgb, (dy, dx), (0, 1))
            acc += sr * sc[..., None]; cnt += sc
        new = (~cov) & (cnt > 0)
        rgb[new] = acc[new] / cnt[new][:, None]; cov = cov | new
    return rgb

def lowpoly(ob, target, sharp=0.62, planar=None, expo=0.7):
    """a chunky low-poly copy of ob (the original stays as the bake source): planar dissolve for flat runs, then collapse
    to `target` triangles, shared between the loose pieces by tris ** expo (so an eyelid or a tooth is not eaten whole
    by a big shell's budget), shaded with hard edges past `sharp` radians so the facets read"""
    lo = copy(ob, ob.name + '_lo')
    if planar:
        d = lo.modifiers.new('pl', 'DECIMATE'); d.decimate_type = 'DISSOLVE'; d.angle_limit = planar; apply_mods(lo)
        bm = bmesh.new(); bm.from_mesh(lo.data); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(lo.data); bm.free()
    if tris(lo) > target:
        activate(lo)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
        pcs = [o for o in bpy.context.selected_objects]
        if len(pcs) > 1:
            ts = np.array([tris(o) for o in pcs], float)
            w = ts ** expo; share = target * w / w.sum()
            for o, t, sh in zip(pcs, ts, share):
                decimate(o, max(min(t, 12), int(sh)))
            lo = join(pcs, ob.name + '_lo')
        decimate(lo, target)
    shade(lo, sharp=sharp)
    return lo

def finish_pixel(objs, name, tpm=36, poly=2500, polys=None, fam=7, levels=5, sat=1.25, dither=0.3, gain=1.5, spread=0.5, sharp=0.62,
                 edges=True, edge_thr=0.45, density=None, max_size=256, ss=4, keep=None, spikes=0.45, angle=66, planar=None):
    """the pixel look (see above). poly: total triangle budget shared by part in proportion to its detailed tris
    (polys={part: n} pins a part); tpm: texels per game metre; fam/levels: colour families and ramp steps"""
    for o in objs:
        if not np.isfinite(get_co(o)).all(): raise RuntimeError('[blkit] %s has NaN / inf vertices' % o.name)
    if spikes: check_spikes(objs, spikes)
    polys = polys or {}
    tot = sum(tris(o) for o in objs if o.name not in polys) or 1
    left = max(len(objs) * 40, poly - sum(polys.values()))
    los = []
    for o in objs:
        tgt = polys.get(o.name) or max(40, int(left * tris(o) / tot))
        lo = lowpoly(o, tgt, sharp, planar)
        nm = o.name; o.name = nm + '_hi'; lo.name = nm; lo.data.name = nm
        los.append((o, lo))
    lows = [lo for _, lo in los]
    unwrap(lows, margin=0.01, angle=angle, density=density)
    # the image side for ~tpm texels per metre over the parts' area as packed
    surf = 0.0; uva = 0.0
    for lo in lows:
        surf += sum(p.area for p in lo.data.polygons)
        uv = lo.data.uv_layers['UVMap']
        for p in lo.data.polygons:
            pts = [uv.data[i].uv for i in p.loop_indices]
            a = 0.0
            for i in range(1, len(pts) - 1):
                a += abs((pts[i][0] - pts[0][0]) * (pts[i + 1][1] - pts[0][1]) - (pts[i + 1][0] - pts[0][0]) * (pts[i][1] - pts[0][1])) / 2
            uva += a
    size = int(np.clip(math.ceil(tpm * math.sqrt(surf / max(uva, 1e-6)) / 8) * 8, 32, max_size))
    S = size * ss
    img = bpy.data.images.new(name + '_hi', S, S, alpha=True)
    img.colorspace_settings.name = 'sRGB'
    img.pixels.foreach_set(np.zeros(S * S * 4, np.float32))
    seen = set()
    for o, lo in los:
        for m in lo.data.materials:
            if m is None or m.name in seen: continue
            seen.add(m.name)
            tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; m.node_tree.nodes.active = tn
    sc = bpy.context.scene
    for o, lo in los:
        ext = float((get_co(o).max(0) - get_co(o).min(0)).max())
        activate(lo, [o])
        bpy.ops.object.bake(type='EMIT', margin=0, use_clear=False, use_selected_to_active=True,
                            cage_extrusion=max(0.004, ext * 0.04), max_ray_distance=0.0)
    px = np.empty(S * S * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(S, S, 4)
    # supersampled average per game texel (alpha weighted), coverage where most of the texel was baked
    blk = px.reshape(size, ss, size, ss, 4).transpose(0, 2, 1, 3, 4).reshape(size, size, ss * ss, 4)
    a = blk[..., 3]; cov = a.mean(-1) > 0.3
    rgb = (blk[..., :3] * a[..., None]).sum(2) / np.maximum(1e-6, a.sum(-1))[..., None]
    rgb = np.clip(rgb, 0, 1)
    out, F, Lv, ramps = pixel_quantise(rgb, cov, fam, levels, sat, dither, gain, spread, keep=keep)
    if os.environ.get('BLPIX_DEBUG'):
        dd = os.environ['BLPIX_DEBUG']; os.makedirs(dd, exist_ok=True)
        np.save(f'{dd}/{name}_rgb.npy', rgb); np.save(f'{dd}/{name}_cov.npy', cov); np.save(f'{dd}/{name}_q.npy', out)
        np.save(f'{dd}/{name}_px.npy', px[::ss, ::ss])
    if edges:
        vx, cc = _edge_masks(lows, size, edge_thr)
        for (msk, d) in ((vx, 1), (cc, -1)):
            m = msk & cov & (F >= 0)
            for y, x in zip(*np.nonzero(m)):
                R = ramps[F[y, x]]
                if R is None: continue
                out[y, x] = R[int(np.clip(Lv[y, x] + d, 0, len(R) - 1))]
    out = _dilate(out, cov, 4)
    fin = bpy.data.images.new(name + '_albedo', size, size, alpha=False)
    fin.colorspace_settings.name = 'sRGB'
    fin.pixels.foreach_set(np.concatenate([out, np.ones((size, size, 1))], -1).astype(np.float32).ravel())
    fin.pack()
    for o, _ in los: delete(o)
    finalize(lows, fin, name)
    export(lows, size)
    print('[blkit] pixel look: %d px image, %d tris' % (size, sum(tris(l) for l in lows)))
    return lows
