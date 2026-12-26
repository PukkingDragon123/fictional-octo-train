"""
THE EXAM ROOM (src/ui/body/health3d.ts): where a unit looks at its own wounds. White glazed tiles, a steel rail and concrete
over them, a glass cabinet, a gurney, a turntable the unit stands on, an instrument trolley. Built with the hall's kit
(hk.py, things.py, room.py) and lit once by Cycles, corner by corner: red the ceiling's tubes, green the exam lamp over the
viewer's left shoulder, blue the caged lamps on the wall. What the light does where the unit stands is kept too (`probe`),
so a body that moves is lit by the same room.
    python exam.py things        its own pieces      (HALL_SRC, HALL_WORK: hk.py)
    python exam.py <out dir>     -> exam.bin, exam_v.png   (the unit stands at 0, 0, 0; x right, y up, z to the viewer)
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import things as TH
from things import *
W2, H, ZB, ZF = 2.75, 3.10, -1.95, 3.2; TILE, TOP, TRAY = 2.06, .089, .86
LAMP_AT = (-1.02, 2.12, 1.02)                       # the exam lamp's dish
RAILY = TILE

# ------------------------------------------------------------------ its own pieces
def grid(t, w, h, m, at, rot=(0, 0, 0), step=.085):
    """a flat sheet of small squares facing -y (the light lies on its corners), its lower left at -w/2, 0"""
    nx, nz = max(1, round(w / step)), max(1, round(h / step)); P = [(-w / 2 + w * i / nx, 0, h * j / nz) for j in range(nz + 1) for i in range(nx + 1)]; q = nx + 1
    me = bpy.data.meshes.new('g'); me.from_pydata(P, [], [(j * q + i, j * q + i + 1, (j + 1) * q + i + 1, (j + 1) * q + i) for j in range(nz) for i in range(nx)]); return t.put(me, m, at, rot)
def tiles(): return mat('long_white_tiles', 0xc9cdca, 1.25, .8, (.12, .45), grime=.16, ao=.05, streak=.10)
def crete(): return mat('concrete_wall_009', 0x9a9890, 2.6, .8, (.7, .95), grime=.30, streak=.25)
def slate(): return mat('metal_plate_02', 0x3d444a, .9, .5, (.4, .7), grime=.4)
def wall(name, w):
    """tiles to above a man's head, a steel rail, concrete; a black skirting"""
    t = Thing(name); st = steel(); grid(t, w, TILE - .12, tiles(), (0, 0, .12)); grid(t, w, H - TILE, crete(), (0, .004, TILE)); t.box((w, .05, .055), st, (0, -.018, TILE - .02), b=.008); t.box((w, .035, .12), slate(), (0, -.010, 0), b=.006)
    [t.bolts([(x, -.044, TILE + .008)], .009, st, (90, 0, 0)) for x in np.arange(-w / 2 + .2, w / 2, .62)]; t.finish(1024, 72, maxedge=.6)
def floor(name): t = Thing(name); grid(t, W2 * 2, ZF - ZB, mat('floor_tiles_06', None, 1.92, 1.0, (.2, .5), grime=.22), (0, -ZB, 0), (-90, 0, 0)); t.finish(1024, 64, maxedge=9)
def ceil(name): t = Thing(name); grid(t, W2 * 2, ZF - ZB, crete(), (0, -ZF, H), (90, 0, 0), .2); t.finish(512, 48, maxedge=9)
def table(name):
    """the turntable: a steel drum on a rubber skirt, a ribbed rubber top"""
    t = Thing(name); st, bk, e = steel(), rubber(), enamel(0x7d878c, chips=.6); t.lathe([(0, 0), (.485, 0), (.49, .006), (.49, .022), (.478, .028)], bk, n=40); t.lathe([(.478, .012), (.478, .062), (.468, .070), (.30, .070)], e, n=40); t.lathe([(.462, .066), (.474, .068), (.476, .080), (.466, .087), (.448, .087), (.446, .078)], st, n=40)
    pr = [(0, TOP - .003)]
    for i in range(14): r = .03 + i * .0296; pr += [(r, TOP - .003), (r + .004, TOP), (r + .020, TOP), (r + .024, TOP - .003)]
    t.lathe(pr + [(.446, TOP - .003), (.447, .07)], mat('rubber_tiles', 0x2b2d2e, .5, .45, (.6, .85), grime=.25), n=40)
    t.bolts([(math.cos(a) * .479, math.sin(a) * .479, .043) for a in np.linspace(0, 2 * PI, 14, endpoint=False)], .007, st); t.finish(512, 48, maxedge=.12)
def rule(name):
    """the height rule on the wall: steel, black ticks to the centimetre, a sliding head"""
    t = Thing(name); st, bk = steel(0xb4babc), black(); f = Face(.07, 1.96, 0xc3c6c2, 520)
    for i in range(196): y = i * .01; k = i % 10 == 0; f.rect(0, y, .062 if k else .040 if i % 5 == 0 else .024, .0035 if k else .002, 0x202224)
    t.box((.078, .010, 1.98), st, (0, 0, .06), b=.003); t.plate(.07, 1.96, f.mat(), (0, -.0062, .06 + .99)); [t.box((.11, .02, .035), st, (0, .004, z), b=.004) for z in (.22, 1.80)]; t.box((.10, .035, .05), bk, (0, -.018, 1.86), b=.006); t.box((.05, .20, .014), st, (0, -.11, 1.862), b=.004); t.finish(320, 40)
def box_(name):
    """the housing of the two dials (their faces and needles are the game's), a status lamp over them, its conduit"""
    t = Thing(name); e, st, bk = enamel(0x8d959a, chips=.6), steel(), black(); t.box((.66, .11, .38), e, (0, 0, -.19), b=.014); t.box((.60, .012, .32), enamel(0x3b4247), (0, -.058, -.16), b=.006); [t.lathe([(.103, 0), (.103, .012), (.112, .024), (.122, .018), (.126, 0)], st, (x, -.062, -.005), (90, 0, 0), 28) for x in (-.15, .15)]
    t.bolts([(sx * .29, -.062, sz * .15) for sx in (-1, 1) for sz in (-1, 1)], .010, st, (90, 0, 0)); t.box((.13, .08, .12), e, (0, 0, .23), b=.010); t.lathe([(.032, 0), (.032, .014), (.040, .020), (.044, 0)], st, (0, -.040, .29), (90, 0, 0), 16); t.tube([(0, .01, .35), (0, .01, 1.7)], .016, st, 8, smooth=False); [t.box((.07, .03, .02), st, (0, .01, z), b=.004) for z in (.62, 1.1)]; t.finish(256, 48)
def trolley(name):
    """the instrument trolley: two steel trays with a lip, tube legs on castors, a rubber grip; towels, a brown bottle, a dish"""
    t = Thing(name); st, bk = steel(0xa9b0b4, grime=.25), rubber(); w, d = .62, .38
    for sx in (-1, 1):
        for sy in (-1, 1): x, y = sx * (w / 2 - .02), sy * (d / 2 - .02); t.rod(.0115, TRAY - .07, st, (x, y, .07), n=10); t.rod(.03, .022, bk, (x + .011 * sx, y, .031), (0, 90, 0), 12); t.box((.030, .040, .034), st, (x, y, .045), b=.004)
    for z in (.27, TRAY - .004):
        t.box((w, d, .010), st, (0, 0, z), b=.003); [t.box((w, .008, .034), st, (0, s * (d / 2 - .004), z), b=.003) for s in (-1, 1)]; [t.box((.008, d, .034), st, (s * (w / 2 - .004), 0, z), b=.003) for s in (-1, 1)]
    t.tube([(w / 2, -.14, TRAY + .02), (w / 2 + .06, -.14, TRAY + .10), (w / 2 + .06, .14, TRAY + .10), (w / 2, .14, TRAY + .02)], .0105, st, 8, 4); t.tube([(w / 2 + .061, -.09, TRAY + .104), (w / 2 + .061, .09, TRAY + .104)], .0145, bk, 10, smooth=False)
    cl = mat('hessian_230', 0xd5d2c6, .25, .5, (.85, .98), grime=.2); [t.box((.21, .15, .022), cl, (-.13 + i * .004, 0, .281 + i * .0225), (0, 0, i * 1.5), b=.009) for i in range(4)]; br = mat('leather_white', 0x5a2a10, .4, .4, (.08, .2), grime=.15); t.lathe([(0, 0), (.036, 0), (.038, .006), (.038, .088), (.030, .104), (.013, .114), (.013, .132)], br, (.12, .02, .281), n=16); t.lathe([(0, .02), (.016, .02), (.016, 0)][::-1], bk, (.12, .02, .407), n=12); t.lathe([(.0385, 0), (.0385, .050)], paper(), (.12, .02, .302), n=16); t.rod(.034, .06, cl, (.215, -.03, .281), n=16)
    en = mat('leather_white', 0xdadcd6, .5, .3, (.1, .25), grime=.2); blu = mat('leather_white', 0x2c4672, .5, .3, (.15, .3), grime=.1); t.lathe([(0, .004), (.055, .004), (.080, .026), (.082, .030)], en, (-.21, .11, TRAY + .006), n=20); t.lathe([(.082, .030), (.086, .031), (.084, .026)], blu, (-.21, .11, TRAY + .006), n=20); t.finish(512, 64)
MINE = dict(ex_back=lambda n: wall(n, W2 * 2), ex_side=lambda n: wall(n, ZF - ZB), ex_floor=floor, ex_ceil=ceil, ex_table=table, ex_rule=rule, ex_dials=box_, ex_trolley=trolley)

# ------------------------------------------------------------------ the room, and its light
def layout(P):
    zm = (ZB + ZF) / 2; return [P('ex_floor', 0, 0, 0), P('ex_ceil', 0, 0, 0), P('ex_back', 0, 0, ZB), P('ex_side', -W2, 0, zm, 90), P('ex_side', W2, 0, zm, -90), P('ex_table', 0, 0, 0), P('ex_rule', -.52, 0, ZB + .012), P('ex_dials', -1.12, 1.50, ZB + .058), P('ex_trolley', 1.0, 0, .18, -21.8),
        P('medcab', -2.14, 0, ZB + .27, 0, 0, 0, .98), P('gurney', 2.12, 0, -.72, 82), P('vitals', 1.18, 0, -1.52, -18), P('steelstool', -1.42, 0, -.62, 20, 0, 0, .86), P('dripstand', 2.45, 0, 1.0), P('autoclave', -2.32, 0, .55, 82, 0, 0, .9),
        P('bulkhead', .62, 2.20, ZB + .075, 0), P('bulkhead', -W2 + .075, 2.20, -.55, 90), P('bulkhead', W2 - .075, 2.20, -.55, -90), P('pipes', -1.3, 2.78, ZB + .34), P('pipes', 1.1, 2.78, ZB + .34), P('lightbox', 0, 2.72, -1.02), P('clock', 1.75, 2.24, ZB + .03)]
def main(out, q):
    import time, room as R; t0 = time.time(); R._em.clear(); sc = reset(); L = layout(R.P); order = sorted(set(p[0] for p in L)); L.sort(key=lambda p: order.index(p[0])); m = R.grey(.5); R.cyc(sc, int(96 * q)); sc.cycles.max_bounces = 7
    c, at, nv = R.crowd(L, 'crowd', m); [bpy.data.objects.remove(o) for o in []]
    V3 = lambda *a: Matrix.Translation(a)
    # the tubes: one over the back of the room, one out of sight over the viewer
    for x, z, w in ((0, -1.02, 2.2), (.35, 1.75, 2.2)): R.quad('tube', V3(x, 2.655, z), w, .30, R.R_, 7.0); R.quad('up', V3(x, 2.90, z) @ Matrix.Rotation(PI, 4, 'X'), w, .30, R.R_, 2.4)
    # the exam lamp: a dish, aimed at the unit's middle
    d = Vector(LAMP_AT); aim = (Vector((0, .92, 0)) - d).normalized(); R.quad('lamp', Matrix.Translation(d) @ aim.to_track_quat('-Y', 'Z').to_matrix().to_4x4(), .42, .42, R.G_, 46)
    for x, z, nx, nz in ((.62, ZB + .20, 0, 1), (-W2 + .20, -.55, 1, 0), (W2 - .20, -.55, -1, 0)): R.quad('cage', V3(x, 2.40, z) @ Vector((nx, 0, nz)).to_track_quat('-Y', 'Z').to_matrix().to_4x4(), .16, .30, R.B_, 20, True)
    a = c.data.color_attributes.new('L', 'FLOAT_COLOR', 'POINT'); c.data.color_attributes.active_color = a; R.bake_light(c, 'VERTEX_COLORS'); lv = np.empty(nv * 4, np.float32); c.data.color_attributes['L'].data.foreach_get('color', lv); lv = lv.reshape(-1, 4)[:, :3]; print('exam lit', nv, 'corners', round(time.time() - t0), 's', flush=True)
    # the probe: six small cards at five heights where the unit stands: all the light, less what comes straight from the exam lamp
    HS = (.12, .5, .9, 1.3, 1.7); D = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]; vs, fs = [], []
    for h in HS:
        for n in D:
            N = Vector(n); u = N.orthogonal().normalized(); w = N.cross(u); p = Vector((0, h, 0)) + N * .03; k = len(vs); vs += [p + (u * a_ + w * b_) * .03 for a_, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; fs.append((k, k + 1, k + 2, k + 3))
    me = bpy.data.meshes.new('probe'); me.from_pydata([(p.x, -p.z, p.y) for p in vs], [], fs); me.materials.append(m); o = bpy.data.objects.new('probe', me); bpy.context.collection.objects.link(o); me.color_attributes.new('L', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = me.color_attributes['L']; sc.cycles.samples = int(1024 * q)
    def card(ind):
        b = sc.render.bake; b.use_pass_direct = not ind; b.use_pass_indirect = True; b.use_pass_color = False; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'INDIRECT'} if ind else {'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS', use_clear=True); a = np.empty(len(vs) * 4, np.float32); me.color_attributes['L'].data.foreach_get('color', a); return a.reshape(len(HS), 6, 4, 4)[..., :3].mean(2)
    # (the cards hide one another a little: the room's light is what matters)
    A, I = card(False), card(True); A[..., 1] = I[..., 1]; print('probe', A.round(2).tolist(), flush=True)
    # what the lamp gives straight on, at the unit's middle: the game's own lamp is set by it
    r = d - Vector((0, .92, 0)); print('lamp at', r.length)
    w = 256; h = -(-nv // w); T_ = np.zeros((h, w, 3), np.uint8); T_.reshape(-1, 3)[:nv] = R.code(lv); Image.fromarray(T_).save(f'{out}/exam_v.png', optimize=True)
    # the things themselves, each once (as pack.py)
    J, B = {}, b''
    def add(b):
        nonlocal B; o_ = len(B); B += b + b'\0' * (-len(b) % 4); return [o_, len(b)]
    for n in sorted(set(p[0] for p in L)):
        z = np.load(f'{WORK}/{n}.npz'); v, no, u, i = z['v'], z['n'], z['u'], z['i']; k = float(np.abs(v).max()); p = np.zeros((len(v), 4), '<i2'); p[:, :3] = np.round(v / k * 32767); qn = np.zeros((len(v), 4), 'i1'); qn[:, :3] = np.round(no * 127); I_ = i.astype('<u2')
        J[n] = dict(k=k, n=len(v), t=len(i), p=add(p.tobytes()), q=add(qn.tobytes()), u=add(np.round(np.clip(u, 0, 1) * 65535).astype('<u2').tobytes()), i=add(I_.tobytes()), c=add(z['tex'].tobytes()), m=add(z['mr'].tobytes()))
    j = json.dumps(dict(v=1, things=J, places=[[p[0], *[round(float(x), 4) for x in p[1:]], int(o_)] for p, o_ in zip(L, at)], heights=HS, probe=A.round(4).tolist(), lamp=LAMP_AT), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f'{out}/exam.bin', 'wb').write(struct.pack('<II', 0x4D415845, len(j)) + j + B); print('EXAM', len(L), 'things', sum(q_['t'] for q_ in J.values()) // 3, 'tris', (len(j) + len(B)) // 1024, 'KB', round(time.time() - t0), 's', flush=True)
if __name__ == '__main__':
    import struct
    if sys.argv[1] == 'things': [MINE[n](n) for n in (sys.argv[2:] or MINE)]
    else: main(sys.argv[1], float(os.environ.get('HALL_Q', '1')))
