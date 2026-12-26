"""
THE LIFE BARS: the player's bars at the bottom left. One steel instrument housing: a heart monitor, two thick sight tubes of
fluid (health, stamina) and three short ones (mind, food, water), each with its real object in a pocket. Rendered twice,
drained and full: the game (src/ui/bars/lifeBars.ts) lays the full picture over the drained one up to the level.
  for s in 0.75 1 1.5; do SC=$s python bars.py; done; python bars_pack.py
"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.join(HERE, '..', '..', '..')
from platekit import *
import blkit as _bk
OUT = os.environ.get('OUT', '/tmp/lifebars'); os.makedirs(OUT, exist_ok=True); SC = float(os.environ.get('SC', 1)); BL = os.path.join(ROOT, 'public', 'models', 'bl', '')
reset(12); studio(int(os.environ.get('SPP', 12)), key=1.5, fill=0.42); K = KIT
def lamp_(x, y, z, size, e, c):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = c; o = link(bpy.data.objects.new('a', l)); o.location = V(x, y, z); o.rotation_euler = (V(-20, 0, 0) - V(x, y, z)).to_track_quat('-Z', 'Y').to_euler()
lamp_(-150, 230, 190, 70, 1.25e6, (1.0, 0.90, 0.74)); lamp_(260, 40, 160, 60, 1.6e5, (0.62, 0.78, 1.0))
W, H = 410, 152                      # the picture; the page's (0, 0) is its middle
def at(x, y): return x - W / 2, y - H / 2   # from the bottom left
def hz(x0, x1, y, z, prof, m, segs=36, i=None, bevel=0.0):
    """a turned piece lying along x: prof [(r, along)]"""
    o = turn('hz', prof, m, segs, None, 0.6, bevel); xform(o, M(T(x0, y, z), RY(math.pi / 2))); return num(o, i=i)
def bar(x0, x1, y, z, r, m, i=None, bevel=0.0): return hz(x0, x1, y, z, [(0, 0), (r, 0), (r, x1 - x0), (0, x1 - x0)], m, i=i, bevel=bevel)

# -------------------------------------------------------------------- the fluids
def fluid(name, deep, mid, glow):
    """seen through its glass: dark at the bottom, light where the lamp comes through, a gloss over all"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links; p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); g = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], sp.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; L.new(sp.outputs[2], mr.inputs['Value']); mr.inputs['From Min'].default_value = -0.75; mr.inputs['From Max'].default_value = 0.95
    no = N.new('ShaderNodeTexNoise'); L.new(tc.outputs['Object'], no.inputs['Vector']); no.inputs['Scale'].default_value = 0.07; no.inputs['Detail'].default_value = 5; no.inputs['Distortion'].default_value = 1.6
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; L.new(no.outputs['Fac'], ad.inputs[0]); ad.inputs[1].default_value = 0.55; L.new(mr.outputs[0], ad.inputs[2])
    su = N.new('ShaderNodeMath'); su.operation = 'SUBTRACT'; L.new(ad.outputs[0], su.inputs[0]); su.inputs[1].default_value = 0.28; su.use_clamp = True
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(su.outputs[0], mx.inputs[0]); lin = lambda h: (*[c ** 2.2 for c in srgb(h)], 1); mx.inputs[6].default_value = lin(deep); mx.inputs[7].default_value = lin(mid)
    L.new(mx.outputs[2], p.inputs['Base Color']); L.new(mx.outputs[2], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = glow; p.inputs['Roughness'].default_value = 0.5; p.inputs['Coat Weight'].default_value = 1.0; p.inputs['Coat Roughness'].default_value = 0.05; return m
FL = dict(hp=fluid('f_hp', 0x220203, 0x740c0a, 0.10), st=fluid('f_st', 0x3a1c04, 0x8e5614, 0.10), mind=fluid('f_mind', 0x1e1630, 0x5e4e80, 0.12), food=fluid('f_food', 0x2c1406, 0x7c4620, 0.12), water=fluid('f_water', 0x0a202c, 0x34687e, 0.12))
EMPTY = pm('empty', 0x0e1112, rough=0.35, coat=1.0, mottle=0.12, grime=0.5, spec=0.6)
MARK = pm('mark', 0xe8e2cc, rough=0.7, mottle=0.1, grime=0.2); PIT = pm('pit', 0x101214, rough=0.85, mottle=0.2, grime=0.6)
ENAM = K('enamel', 'enam', base=0x6d7574, chips=0.7, wear=0.8)
TUBES = []
def sight(k, x0, x1, y, r, z=3.0, marks=10, fit=None):
    """a sight tube in its slot: glass, ferrules, clamps, marks on the glass"""
    fit = fit or K.brass; L = x1 - x0
    num(slab('slot', chamfer(L + r * 1.6, r * 2 + 8, 3, *at((x0 + x1) / 2, y)), -9, -8, PIT))
    a, b = at(x0, y); g = bar(a, a + L, b, z - 3, r, EMPTY); TUBES.append((k, g, x0, x1, y, r))
    for s, x in ((1, a), (-1, a + L)):   # ferrules: a hexagon nut, a ring, a pipe into the housing
        q = nid(); o = turn('nut', [(0, 0), (r * 1.20, 0), (r * 1.32, 1), (r * 1.32, 5), (r * 1.20, 6), (0, 6)], fit, 6, None, 0.3, 0.3); xform(o, M(T(x - 3 - s * 2, b, z - 3), RY(math.pi / 2))); num(o, i=q)
        bar(x + (2.2 if s > 0 else -4.6), x + (4.6 if s > 0 else -2.2), b, z - 3, r * 1.13, K.steel, bevel=0.4)
        bar(x + (-9 if s > 0 else 4), x + (-4 if s > 0 else 9), b, z - 4, r * 0.72, K.copper)
    n = marks
    for j in range(1, n):
        x = a + 5 + (L - 10) * j / n; big = j * 2 == n; w = 0.28
        for q in np.linspace(-1.12, -1.12 + (0.62 if big else 0.36), 7): o = slab('mk', rect(0.9, r * 0.13), 0, 0.12, MARK); xform(o, M(T(x, b, z - 3), RX(q), T(0, 0, r + 0.02))); num(o, i=900)
    return g

# -------------------------------------------------------------------- the housing
cx, cy = at(0, 0)
X0, X1, Y0, Y1 = 8, 402, 8, 122
mid = at((X0 + X1) / 2, (Y0 + Y1) / 2)
def P(*q): return [at(x, y) for x, y in q]
body = P((X0 + 6, Y0), (X1 - 20, Y0), (X1 - 2, Y0 + 16), (X1 - 2, Y1 - 30), (X1 - 16, Y1 - 14), (116, Y1 - 14), (106, Y1), (X0 + 6, Y1), (X0, Y1 - 6), (X0, Y0 + 6))
num(slab('back', body, -30, -12, K.gun, 2.0))
SL = lambda x0, x1, y, r: (chamfer(x1 - x0 + r * 1.3, r * 2 + (8 if r > 7 else 5), 3, *at((x0 + x1) / 2, y)), -9.5)
T1 = ('hp', 132, 366, 87, 12.5); T2 = ('st', 132, 366, 56, 8.5); NEED = [('mind', 160, 202), ('food', 250, 292), ('water', 340, 382)]; NY = 25; NR = 6.4
num(slab('face', body, -14, 0, ENAM, 1.8, holes=[SL(T1[1], T1[2], T1[3], T1[4]), SL(T2[1], T2[2], T2[3], T2[4])] + [SL(a, b, NY, NR) for _, a, b in NEED] + [(chamfer(30, 30, 3, *at(a - 25, NY)), -11) for _, a, b in NEED] + [(chamfer(88, 62, 5, *at(58, 82)), None)]))
# a second skin of steel round the monitor, a rubber bumper at the left, strap lugs
frame(96, 70, 7, 6, *at(58, 82), -1, 4, K.gun, 1.2); corners(86, 60, *at(58, 82), 4, 2.4)
pl(chamfer(84, 58, 7, *at(58, 82)), -10, 1.5, K.rubber, 2.2, [(chamfer(72, 46, 6, *at(58, 82)), None)])
num(slab('scr', chamfer(74, 48, 6, *at(58, 82)), -12, -7, K.crt, 1.5))
for y in (26, 65, 104): pl(chamfer(9, 20, 3, *at(6, y)), -18, 5, K.rubber, 1.6); scr(*at(6, y), 5, 1.8)
# edge rails: the housing is a casting, not a card
num(tube('r1', [(*at(120, 110), -6), (*at(250, 110), -6), (*at(382, 110), -6)], 2.6, K.steel)); [pl(chamfer(8, 9, 1.5, *at(x, 109)), -10, -1, K.gun, 0.8) for x in (126, 204, 296, 377)]
scr(*at(395, 104), 0, 2.2); scr(*at(395, 42), 0, 2.2); scr(*at(113, 112), 0, 2.2)
# grooves between the rows
num(slab('gr', rect(276, 1.4, *at(262, 43.6)), -0.3, 0.06, K.void)); num(slab('gr', rect(1.4, 62, *at(379, 76)), -0.3, 0.06, K.void))
for k in (T1, T2): sight(k[0], k[1], k[2], k[3], k[4], marks=10 if k[0] == 'hp' else 10)
for k, a, b in NEED: sight(k, a, b, NY, NR, marks=4, fit=K.steel); frame(33, 33, 4, 2.4, *at(a - 25, NY), -1, 2.2, K.steel, 0.7)
# under the monitor: a pulse lamp, a selector, a label
cyl(*at(24, 27), 0, [(0, 0), (7.5, 0), (7.5, 2), (5.6, 3), (5.6, 1.5), (0, 1.5)], K.steel); LAMP = pm('lamp', 0xa01810, rough=0.15, coat=1.0, glow=0.5, mottle=0.0, grime=0.0); cyl(*at(24, 27), 1.2, [(0, 3.4), (2.2, 3.2), (4.2, 2.0), (5.3, 0), (0, 0)][::-1], LAMP)
cyl(*at(46, 27), 0, [(0, 0), (9, 0), (9, 1), (7.4, 1.6), (7.0, 7), (6.2, 7.8), (0, 7.8)], K.bake); o = slab('pt', chamfer(2.2, 13, 0.8), 0, 2.4, K.bone, 0.4); xform(o, M(T(*at(46, 27), 7.4), RZ(-0.7))); num(o)
ticks(*at(46, 27), 10, 12.4, -2.2, 2.2, 7, 0.02, MARK, 901, 0.9)
tag(*at(82, 27), 34, 18, 0, 3, seed=7); [scr(*at(x, 27), 0.3, 1.3, K.brass) for x in (67.5, 96.5)]
# hoses: out of the monitor block into the tubes' heads
num(tube('h1', [(*at(102, 100), 2), (*at(111, 98), 10), (*at(117, 91), 7), (*at(125, 87), 0)], 2.6, K('rubber', 'hr', base=0x5a1a14, mottle=0.2)))
num(tube('h2', [(*at(102, 64), 2), (*at(111, 63), 9), (*at(117, 58), 6), (*at(125, 56), 0)], 2.2, K.rubber))
# at the right end: both lines run into one brass manifold with its hand wheel
q = nid(); num(tube('mf', [(*at(389, 90), -1), (*at(390, 72), 0), (*at(389, 53), -1)], 4.2, K.brass), i=q)
for y in (87, 56): bar(at(372, y)[0], at(392, y)[0], at(0, y)[1], -1, 3.6, K.copper); hz(at(384, y)[0], 0, at(0, y)[1], -1, [(0, 0), (6.2, 0), (6.2, 10), (0, 10)], K.brass, 6, bevel=0.6)
bx, by = at(389, 72); cyl(bx, by, 2, [(0, 0), (6.2, 0), (6.2, 3), (3, 4), (3, 9), (0, 9)], K.brass, 20)
o = slab('wh', circ(12.0, 32), 0, 3.4, K('red', 'wheel', base=0x7c1712), 1.2, holes=[(circ(8.8, 28), None)]); xform(o, T(bx, by, 9)); q = nid(); num(o, i=q)
for a in (0.4, 0.4 + math.pi / 3, 0.4 + 2 * math.pi / 3): o = slab('sp', rect(19, 2.4), 0, 2.2, K('red', 'wheel2', base=0x7c1712), 0.4); xform(o, M(T(bx, by, 9.6), RZ(a))); num(o, i=q)
scr(bx, by, 12, 2.6, K.steel)

# -------------------------------------------------------------------- the real things in their pockets
def thing(name, x, y, h, rot=(0, 0, 0), z=-6, lift=1.0):
    b = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=BL + name + '.glb'); new = [o for o in bpy.data.objects if o not in b]; ms = [o for o in new if o.type == 'MESH']; bpy.context.view_layer.update()
    R = M(RX(rot[0]), RY(rot[1]), RZ(rot[2])); bb = []
    for o in ms:
        mw = o.matrix_world.copy(); o.parent = None; o.data.transform(mw); o.matrix_world.identity(); xform(o, R); bb += [tuple(v.co) for v in o.data.vertices]
        for m in o.data.materials:
            if not m or not m.use_nodes: continue
            if lift != 1:
                nt = m.node_tree
                for t_ in [n for n in nt.nodes if n.type == 'TEX_IMAGE']:
                    to = [l.to_socket for l in nt.links if l.from_node == t_ and l.from_socket.name == 'Color']; g_ = nt.nodes.new('ShaderNodeGamma'); g_.inputs[1].default_value = lift; nt.links.new(t_.outputs[0], g_.inputs[0]); [nt.links.new(g_.outputs[0], z_) for z_ in to]
            for p in m.node_tree.nodes:
                if p.type == 'BSDF_PRINCIPLED': p.inputs['Roughness'].default_value = 0.42 if not p.inputs['Roughness'].is_linked else 0
                if p.type == 'TEX_IMAGE': p.interpolation = 'Linear'
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)
    A = np.array(bb); lo, hi = A.min(0), A.max(0); s = h / max(hi[2] - lo[2], (hi[0] - lo[0]) * 0.95); c = (lo + hi) / 2; q = nid(); X, Y = at(x, y)
    for o in ms: xform(o, M(T(X, Y, z), np.diag([s, s, s, 1.0]), T(-c[0], -c[2], c[1]))); num(o, i=q)
    print('[thing]', name, len(ms), (hi - lo).round(3), flush=True)
PX = [a - 25 for _, a, b in NEED]
thing('item_canned_beans', PX[1], NY, 27, (0.30, -0.25, 0.06), 3); thing('item_canteen', PX[2], NY + 0.5, 29, (0.12, 0.45, 0.12), 3, 0.78)
# mind: the last one's brain in its specimen jar
from iconset import I as IC
X, Y = at(PX[0], NY); q = nid(); br = IC['brain'](); br = br if isinstance(br, (list, tuple)) else [br]; A = np.concatenate([get_co(o) for o in br]); lo, hi = A.min(0), A.max(0); print('brain', lo, hi); s_ = 21.0 / (hi - lo)[:2].max(); c = (lo + hi) / 2
BRM = pm('brm', 0xc07a70, rough=0.32, grime=0.0, mottle=0.18, stain=0.35, stain_c=0x7a2c30, coat=0.6, glow=0.10)
for o in br: give(o, BRM); xform(o, M(T(X, Y - 0.8, 3), RY(0.35), np.diag([s_, s_, s_, 1.0]), T(*(-c)))); num(o, i=q)
JAR = bpy.data.materials.new('jar'); JAR.use_nodes = True; nt = JAR.node_tree; p = nt.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (0.55, 0.72, 0.62, 1); p.inputs['Alpha'].default_value = 0.07; p.inputs['Roughness'].default_value = 0.2; p.inputs['Specular IOR Level'].default_value = 0.1
q = nid(); jr = lathe('jar', [(0, -11.5), (11.6, -11.5), (12.6, -10), (12.6, 8.5), (10.6, 10.4), (0, 10.4)], 32); shade(jr, 0.6); give(jr, JAR); xform(jr, M(T(X, Y - 1, 3), RX(0.12))); num(jr, i=q)
num(tube('gl', [(X - 9.5, Y - 9, 12.5), (X - 10, Y - 1, 13), (X - 9.5, Y + 6, 12.5)], 0.7, MARK)); num(tube('gl2', [(X + 10.4, Y - 7, 11), (X + 10.8, Y - 2, 11.4), (X + 10.4, Y + 2, 11)], 0.4, MARK)); num(slab('jb', chamfer(25, 25, 3, X, Y - 1), -11, -10.5, pm('jarb', 0x5c7a6a, rough=0.6, glow=0.10, mottle=0.2)))
ld = lathe('lid', [(0, 10), (11.4, 10), (11.4, 13.6), (10.4, 14.6), (0, 14.6)], 32, None); shade(ld, 0.6); give(ld, K.steel); xform(ld, M(T(X, Y - 1, 3), RX(0.12))); num(ld)

# -------------------------------------------------------------------- the pictures
w, h = int(W * SC), int(H * SC)
def shoot(tag_):
    sc = bpy.context.scene; ss = 3; camera(W, H, ss); sc.render.resolution_x = w * ss; sc.render.resolution_y = h * ss; a = shrink(_render(), w, h); sc.render.resolution_x = w; sc.render.resolution_y = h
    return a
from platekit import _render
A0 = shoot('empty'); camera(W, H, 1); bpy.context.scene.render.resolution_x = w; bpy.context.scene.render.resolution_y = h; D = ids(w, h)
for k, g, *_ in TUBES: g.data.materials.clear(); g.data.materials.append(FL[k])
A1 = shoot('full'); m = A0[..., 3] > 0.5
ln = lines(D); TK = dict(sharp=0.7, contrast=1.14, sat=1.02, lift=0.0); R0 = tone(A0, m, **TK) * ln; R1 = tone(A1, m, **TK) * ln; Pq = palette(np.concatenate([R0[m], R1[m]]), 110)
def out(r, name):
    o = np.zeros((h + 6, w + 6, 4), np.float32); M_ = np.zeros((h + 6, w + 6), bool); M_[3:-3, 3:-3] = m; o[3:-3, 3:-3, :3] = snap(r, m, Pq, 0.03); o[M_, 3] = 1; ol = ~M_ & (np.roll(M_, 1, 0) | np.roll(M_, -1, 0) | np.roll(M_, 1, 1) | np.roll(M_, -1, 1)); o[ol] = (*OUTL, 1)
    Image.fromarray((np.clip(o, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(f'{OUT}/{name}_{SC:g}.png')
out(R0, 'empty'); out(R1, 'full'); json.dump(dict(w=W, h=H, tubes=[[k, *q] for k, g, *q in TUBES]), open(f'{OUT}/bars.json', 'w')); print('done')
