"""
THE WORKBENCH'S THINGS: made with the hall's kit (../hall/hk.py: photographed surfaces, worn where they are used, baked into
one small picture each) or found (Poly Haven, CC0: bench vice, claw hammer, saw, plane, spanners, oil can, lamp ...).
Blender axes, metres: x right, z up off the bench top, the unit stands at -y.      python things.py [name ...]
    HALL_SRC   src/<model>/<model>.gltf and tex/<surface>/{diff,rough,nor,ao}.jpg      HALL_WORK   where the .npz go
"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../hall'))
import random
from hk import *
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/fonts')

# ------------------------------------------------------------------ surfaces
def turn(m, z=0, x=0, y=0):
    """the grain runs along x instead of y"""
    n = next(q for q in VIEW[m.name]['nt'].nodes if q.type == 'MAPPING'); n.inputs['Rotation'].default_value = (rad(x), rad(y), rad(z)); return m
def over(m, col, mask, amount=1.0):
    """lay a colour on a surface where `mask` (a function given the node makers) says"""
    v = VIEW[m.name]; nt = v['nt']; N, L = nt.nodes, nt.links.new; tc = N.new('ShaderNodeTexCoord').outputs['Object']; s = mask(N, L, tc)
    k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.use_clamp = True; L(s, k.inputs[0]); k.inputs[1].default_value = amount; x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L(k.outputs[0], x.inputs[0])
    if hasattr(v['c'], 'links'): L(v['c'], x.inputs[6])
    else: x.inputs[6].default_value = (*v['c'][:3], 1)
    x.inputs[7].default_value = (*lin(col), 1); v['c'] = x.outputs[2]; return m
def noise(scale, lo, hi, st=(1, 1, 1), seed=0.0, det=4):
    def f(N, L, tc):
        a = N.new('ShaderNodeMapping'); L(tc, a.inputs[0]); a.inputs['Scale'].default_value = st; a.inputs['Location'].default_value = (seed, seed * 1.7, seed * .3); n = N.new('ShaderNodeTexNoise'); L(a.outputs[0], n.inputs['Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = det
        r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; L(n.outputs[0], r.inputs['Value']); r.inputs['From Min'].default_value = lo; r.inputs['From Max'].default_value = hi; return r.outputs[0]
    return f
def spot(cx, cy, r, soft, ns=0.4, ring=0.0, seed=0.0):
    """a stain round (cx, cy); ring: how wide, for the mark a cup or a tin leaves"""
    def f(N, L, tc):
        def m(op, a, b=0.0, c=None):
            x = N.new('ShaderNodeMath'); x.operation = op
            for i, q in enumerate((a, b) + (() if c is None else (c,))):
                if hasattr(q, 'links'): L(q, x.inputs[i])
                else: x.inputs[i].default_value = q
            return x.outputs[0]
        s = N.new('ShaderNodeSeparateXYZ'); L(tc, s.inputs[0]); dx, dy = m('SUBTRACT', s.outputs[0], cx), m('SUBTRACT', s.outputs[1], cy); d = m('SQRT', m('ADD', m('MULTIPLY', dx, dx), m('MULTIPLY', dy, dy)))
        n = N.new('ShaderNodeTexNoise'); L(tc, n.inputs['Vector']); n.inputs['Scale'].default_value = 1.1 / r; n.inputs['Detail'].default_value = 5; d = m('ADD', d, m('MULTIPLY', m('SUBTRACT', n.outputs[0], .5), r * ns * 2))
        if ring: d = m('ABSOLUTE', m('SUBTRACT', d, r)); e = m('SUBTRACT', 1.0, m('DIVIDE', d, ring)); return m('MULTIPLY', m('MAXIMUM', e, 0.0), n.outputs[0])
        return m('MAXIMUM', m('MINIMUM', m('DIVIDE', m('SUBTRACT', r + soft, d), soft), 1.0), 0.0)
    return f
def holes(px, pz, r, axes=(0, 2)):
    """a punched sheet: a hole every px, pz metres"""
    def f(N, L, tc):
        def m(op, a, b=0.0):
            x = N.new('ShaderNodeMath'); x.operation = op
            for i, q in enumerate((a, b)):
                if hasattr(q, 'links'): L(q, x.inputs[i])
                else: x.inputs[i].default_value = q
            return x.outputs[0]
        s = N.new('ShaderNodeSeparateXYZ'); L(tc, s.inputs[0]); a, b = (m('SUBTRACT', m('PINGPONG', s.outputs[i], p / 2), 0.0) for i, p in zip(axes, (px, pz))); d = m('SQRT', m('ADD', m('MULTIPLY', a, a), m('MULTIPLY', b, b))); return m('LESS_THAN', d, r)
    return f
WOOD = lambda c, span=1.0, **k: turn(mat('oak_veneer_01', c, span, **{**dict(con=1.5, rough=(.42, .72), chip=0xc9a070, chips=.55, cw=.005, grime=.6), **k}), 90)
PAINT = lambda c, **k: mat('painted_concrete_02', c, .6, **{**dict(con=1.2, rough=(.34, .55), chip=0x8d9498, chips=.45, cw=.0025, grime=.55, ao=.05), **k})
STEEL = lambda c=0x8b9196, **k: mat('blue_metal_plate', c, .5, **{**dict(con=.8, rough=(.24, .46), metal=1.0, grime=.5, ao=.05), **k})
IRON = lambda c=0x4a4d50, **k: mat('metal_plate', c, .7, **{**dict(con=.7, rough=(.38, .62), metal=.85, chip=0x9aa0a4, chips=.4, cw=.002, grime=.5, ao=.05), **k})
BRASS = lambda c=0xb08d4c, **k: mat('blue_metal_plate', c, .4, con=.7, rough=(.22, .42), metal=1.0, grime=.6, ao=.03, **k)
BLACK = lambda c=0x1b1b1c, **k: mat('leather_white', c, .3, **{**dict(con=.8, rough=(.45, .65), grime=.3, ao=.05), **k})
PAPER = 0xd8cfb8
def font(n, s): return ImageFont.truetype(f'{FONT}/{n}', s) if os.path.exists(f'{FONT}/{n}') else ImageFont.load_default()
def hand(d, x, y, w, col, rng, h=5, lw=1):
    """a written word, too small to read"""
    p = [(x + i * 1.6, y + rng.uniform(-h, h) * .5 * (1 if i % 3 else .3)) for i in range(int(w / 1.6))]; d.line(p, fill=col, width=lw)

T = {}
def thing(f): T[f.__name__] = f; return f

# ------------------------------------------------------------------ the bench itself
@thing
def top():
    t = Thing('top'); ds, y = [.142, .150, .146, .152, .150], -.36
    tint = [0x94775a, 0x866a4e, 0x9c8062, 0x8b6f54, 0x978066]
    for i, (d, c) in enumerate(zip(ds, tint)):
        m = WOOD(c, .9 + .12 * (i % 3), chips=.62); over(m, 0x4b3018, noise(5, .50, .74, (.35, 1, 1), 3.1 + i), .55); over(m, 0xc2996a, noise(2.4, .5, .72, (1, 1, 1), 9.0), .42)
        over(m, 0x20160e, spot(.62, .10, .085, .05, .5), .8); over(m, 0x20160e, spot(-.34, -.16, .05, .05, .7), .55); over(m, 0x2a1c10, spot(.205, -.115, .043, .03, .04, .006), 1.5); over(m, 0x2a1c10, spot(.262, -.075, .043, .03, .04, .005), 1.0); over(m, 0x7a2c20, spot(-.08, .235, .022, .018, .9), .7); over(m, 0x36454e, spot(.36, .20, .028, .02, .9), .6)
        t.box((2.9, d - .0022, .052), m, (0, y + d / 2, -.052), b=.004); y += d
    # what years of work left: saw kerfs, a drill's marks
    rng = random.Random(4); dk = BLACK(0x1c120b, rough=(.9, 1), grime=0)
    for cx, cy, a in ((.135, -.10, 90), (-.24, -.30, 84), (.40, -.31, 96)): [t.box((rng.uniform(.012, .045), .0009, .0006), dk, (cx + rng.gauss(0, .035), cy + rng.gauss(0, .02), -.0002), (0, 0, a + rng.gauss(0, 7)), b=0) for _ in range(6)]
    for _ in range(26): r = rng.uniform(.0011, .0026); t.lathe([(0, .0004), (r, .0003)], dk, (rng.uniform(-.6, .7), rng.uniform(-.33, .3), 0), n=8)
    t.finish(2048, 110, 1, maxedge=9)
@thing
def edge():
    """the front beam with a steel rule let into it, and what hangs under it"""
    t = Thing('edge'); t.box((2.9, .062, .13), WOOD(0x7d5834, 1.1, chips=.9, cw=.009), (0, -.392, -.131), b=.006)
    W, H = 3600, 96; im = Image.new('RGB', (W, H), (150, 154, 156)); d = ImageDraw.Draw(im); f = font('alagard.ttf', 34); rng = random.Random(1)
    for _ in range(500): x = rng.uniform(0, W); d.line([(x, rng.uniform(0, H)), (x + rng.uniform(-60, 60), rng.uniform(0, H))], fill=(rng.choice([124, 176, 138]),) * 3)
    for mm in range(0, 901): x = mm * 4; h = 44 if mm % 10 == 0 else 32 if mm % 5 == 0 else 20; d.line([(x, H), (x, H - h)], fill=(18, 18, 20), width=2)
    for cm in range(1, 90): s = str(cm); w = d.textlength(s, font=f); d.text((cm * 40 - w / 2, 8), s, fill=(18, 18, 20), font=f)
    t.plate(.9, .024, mat('leather_white', rough=(.3, .3), metal=.9, img=im), (.0, -.376, .0007), (-90, 0, 0)); [t.lathe([(0, .0012), (.003, .0012), (.0036, .0004)], BRASS(), (x, -.376, .0003), n=8) for x in (-.43, .43)]
    for x in (-.9, -.1, .7): t.box((.72, .02, .15), WOOD(0x6a4a2b, 1.0), (x, -.372, -.285)); t.tube([(x - .05, -.385, -.2), (x - .045, -.41, -.205), (x + .045, -.41, -.205), (x + .05, -.385, -.2)], .005, IRON(0x34373a), 8)
    t.finish(1024, 72, 1, maxedge=9)
@thing
def wall():
    """the shop's wall: painted dark to shoulder height, bare above; the opening for the glass is left in it"""
    t = Thing('wall'); lo = mat('worn_plaster_wall', 0x74807b, 2.2, con=.75, own=.22, rough=(.45, .7), grime=.5, streak=.5, ao=.25); hi = mat('concrete_slab_wall', 0x8a877c, 2.4, con=1.0, own=.3, rough=(.75, .95), grime=.5, streak=.5, ao=.25)
    x0, x1, z0, z1 = .66, 1.24, .15, .78; Y = .385
    for a, b, c, d in ((-1.9, x0, -.95, .92), (x0, x1, -.95, z0), (x1, 1.9, -.95, .92), (x0, x1, z1, .92)): t.box((b - a, .12, d - c), lo, ((a + b) / 2, Y + .06, c), b=0)
    t.box((3.8, .12, .8), hi, (0, Y + .06, .92), b=0); t.box((3.8, .012, .016), PAINT(0x2e3231), (0, Y - .002, .912), b=.003); t.finish(1024, 72, 1, maxedge=9)
@thing
def board():
    """a punched steel sheet on battens"""
    t = Thing('board'); m = over(PAINT(0x6d7672, chips=.3, streak=.35, rough=(.32, .5), grime=.4), 0x0c0d0d, holes(.025, .025, .0031), 1.0); t.box((1.14, .004, .50), m, (-.05, .372, .032), b=.0012); fr = PAINT(0x4b5452, chips=.7)
    for z in (.028, .528): t.box((1.17, .016, .018), fr, (-.05, .372, z - .008), b=.002)
    for x in (-.632, .532): t.box((.018, .016, .518), fr, (x, .372, .02), b=.002)
    t.bolts([(x, .363, z) for x in (-.632, .532) for z in (.06, .27, .49)], .0045, STEEL(), (90, 0, 0)); t.finish(1024, 72, 1, maxedge=9)
@thing
def hook():
    t = Thing('hook'); m = STEEL(0xb4b9bc, rough=(.16, .3)); t.tube([(0, .372, -.014), (0, .368, 0), (0, .29, .001), (0, .268, .003), (0, .262, .016)], .0024, m, 8, 5); t.box((.013, .003, .026), m, (0, .368, -.02), b=.001); t.finish(64, 24, 2)
@thing
def shelf():
    t = Thing('shelf'); t.box((1.24, .165, .022), WOOD(0x7b5a38, .9, chips=.9), (-.05, .295, .566), b=.003); st = PAINT(0x3e4543, chips=.7)
    for x in (-.60, -.05, .50): t.box((.026, .15, .003), st, (x, .30, .562), b=.001); t.box((.026, .003, .15), st, (x, .3735, .415), b=.001); t.ext([(.372, .43), (.372, .438), (.236, .562), (.225, .562)], .004, st, (x, 0, 0), b=.0008)
    im = Image.new('RGB', (180, 60), (206, 196, 168)); d = ImageDraw.Draw(im); rng = random.Random(6); [hand(d, 14 + k * 74, 30, 60, (40, 38, 60), rng, 18, 3) for k in range(2)]
    for x in (-.40, -.18, .24): t.box((.062, .003, .021), BRASS(), (x, .2105, .5665), b=.001); t.plate(.054, .014, mat('leather_white', rough=(.8, .8), img=im), (x, .2088, .577))
    t.finish(1024, 72, 1)

# ------------------------------------------------------------------ what stands on it
def screwy(t, m, r, L, at, rot, slot=True):
    t.lathe([(0, 0), (r * .5, .001), (r * .5, L - r * .9), (r, L - r * .5), (r * .98, L), (0, L)], m, at, rot, 7)
def jar(name, seed, fill, lid, body):
    """a glass jar with things in it; its glass is laid over it in the game"""
    t = Thing(name); rng = random.Random(seed); R, H = .036, .105; body(t, rng, R - .005, H * fill)
    lm = PAINT(lid, chips=.7, cw=.0015); t.lathe([(0, H + .001), (R - .002, H + .001), (R - .001, H + .004), (R - .001, H + .017), (R - .004, H + .0195), (R - .008, H + .0185), (0, H + .0185)], lm, n=28); t.lathe([(R - .001, H + .003), (R + .0004, H + .004), (R - .001, H + .005)], lm, n=28)
    im = Image.new('RGB', (200, 130), (212, 203, 176)); d = ImageDraw.Draw(im); d.rectangle((6, 6, 193, 123), outline=(120, 60, 44), width=3); hand(d, 30, 44, 140, (34, 34, 52), rng, 26, 4); hand(d, 30, 84, 90, (34, 34, 52), rng, 20, 3)
    P, F, n = [], [], 8
    for i in range(n + 1): a = -math.pi / 2 + (i / n - .5) * 1.25; P += [(math.cos(a) * (R + .0006), math.sin(a) * (R + .0006), z) for z in (.030, .066)]
    F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]; me = bpy.data.meshes.new('lab'); me.from_pydata(P, [], F); u = me.uv_layers.new(name='face')
    for p in me.polygons:
        for li in p.loop_indices: vi = me.loops[li].vertex_index; u.data[li].uv = (vi // 2 / n, vi % 2)
    t.put(me, mat('leather_white', rough=(.8, .8), img=im)); t.finish(256, 56, 2)
def pile(t, rng, R, H, n, f):
    for i in range(n): a = rng.uniform(0, 6.28); z = H * (i / n); r = R * (rng.random() ** .4 if z < H * .85 else rng.random() ** .6); f((math.cos(a) * r * .86, math.sin(a) * r * .86, z), (rng.uniform(50, 130), rng.uniform(-40, 40), rng.uniform(0, 360)))
@thing
def jar_screw():
    def b(t, rng, R, H): m, m2 = BRASS(), STEEL(0x9a8f7c); t.lathe([(0, 0), (R * .97, 0), (R * .97, H * .8), (0, H * .86)], BRASS(0x5c4a2a), n=18); pile(t, rng, R, H, 120, lambda p, r: screwy(t, rng.choice((m, m, m2)), .0036, .022, p, r))
    jar('jar_screw', 3, .74, 0x3c4a52, b)
@thing
def jar_nut():
    def b(t, rng, R, H): m, m2 = STEEL(0xa4a8aa), STEEL(0x7e7a72); t.lathe([(0, 0), (R * .97, 0), (R * .97, H * .8), (0, H * .86)], STEEL(0x3c3c3c), n=18); pile(t, rng, R, H, 95, lambda p, r: t.lathe([(.0028, 0), (.0062, 0), (.0062, .0046), (.0028, .0046), (.0028, 0)], rng.choice((m, m2)), p, r, 6))
    jar('jar_nut', 7, .58, 0x7c3428, b)
@thing
def jar_nail():
    def b(t, rng, R, H):
        m = IRON(0x6d7072, metal=1)
        for i in range(70): a, r = rng.uniform(0, 6.28), R * rng.random() ** .5 * .82; t.lathe([(0, 0), (.0011, .001), (.0011, .058), (.003, .0585), (.003, .06), (0, .06)], m, (math.cos(a) * r, math.sin(a) * r, .001 + rng.uniform(0, .004)), (rng.uniform(-9, 9), rng.uniform(-9, 9), 0), 6)
    jar('jar_nail', 11, .6, 0x3c4a52, b)
@thing
def jar_bit():
    def b(t, rng, R, H):
        cs = [PAINT(c, chips=0, grime=.1) for c in (0x9c3528, 0x28486c, 0xb89a34, 0x20211f, 0x5a6a3c, 0xc4bfae)]; t.lathe([(0, 0), (R * .97, 0), (R * .97, H * .8), (0, H * .86)], BLACK(), n=18); pile(t, rng, R, H, 110, lambda p, r: t.rod(.0028, .017, rng.choice(cs), p, r, 8))
    jar('jar_bit', 5, .66, 0x51583e, b)
@thing
def glass():
    """the jars' glass alone (drawn see-through in the game)"""
    t = Thing('glass'); R, H = .036, .105; t.lathe([(0, .001), (R - .004, .0005), (R, .004), (R, H - .012), (R - .004, H - .003), (R - .004, H + .002)], mat('leather_white', 0xc8d6d4, 1, rough=(.05, .05), grime=0), n=28); t.finish(16, 4, 1)
@thing
def cabinet():
    """five by five steel drawers, their pulls and tickets; two left open"""
    t = Thing('cabinet'); W, D, H, nx, nz = .43, .20, .40, 4, 6; bd = PAINT(0x53605f, chips=.75, streak=.2); dr = PAINT(0x5d6c6b, chips=.8); dk = BLACK(0x101212); rng = random.Random(9); gx, gz = (W - .02) / nx, (H - .03) / nz
    t.box((W, D - .004, H), dk, (0, .002, 0), b=0)
    for x in (-W / 2 + .004, W / 2 - .004): t.box((.008, D, H), bd, (x, 0, 0), b=.0015)
    for z in (0, H - .008): t.box((W, D, .008), bd, (0, 0, z), b=.0015)
    for i in range(1, nx): t.box((.004, .004, H - .01), bd, (-W / 2 + .01 + i * gx, -D / 2 + .003, .005), b=.0008)
    for k in range(1, nz): t.box((W - .01, .004, .004), bd, (0, -D / 2 + .003, .012 + k * gz), b=.0008)
    st, br = STEEL(0xa6abad), BRASS()
    for i in range(nx):
        for k in range(nz):
            x, z, o = -W / 2 + .01 + (i + .5) * gx, .012 + k * gz, {(2, 4): .055, (0, 1): .022}.get((i, k), rng.uniform(0, .0025)); y = -D / 2 + .003 - o; w, h = gx - .008, gz - .008; t.box((w, .004, h), dr, (x, y, z + .005), b=.0012)
            if o > .01:
                [t.box((.0025, o + .02, h - .012), dr, (x + s * (w / 2 - .003), y + (o + .02) / 2, z + .006), b=0) for s in (-1, 1)]; t.box((w - .006, o + .02, .003), dk, (x, y + (o + .02) / 2, z + .006), b=0); [screwy(t, rng.choice((st, br)), .0035, .02, (x + rng.uniform(-.3, .3) * w, y + .012 + rng.random() * (o - .012), z + .014 + rng.uniform(0, .024)), (rng.uniform(60, 120), 0, rng.uniform(0, 360))) for _ in range(34)]
            t.lathe([(0, 0), (.004, 0), (.004, .005), (.0075, .008), (.0078, .011), (.005, .0135), (0, .014)], st, (x, y - .002, z + h * .30), (90, 0, 0), 10)
            im = Image.new('RGB', (96, 40), (210, 202, 178)); d = ImageDraw.Draw(im); hand(d, 10, 20, rng.uniform(36, 74), (36, 36, 54), rng, 15, 3); t.box((w * .62, .0024, .021), br, (x, y - .0024, z + h * .56), b=.0008); t.plate(w * .54, .015, mat('leather_white', rough=(.8, .8), img=im), (x, y - .0038, z + h * .56 + .0105))
    t.finish(1024, 96, 1)
@thing
def tray():
    """a pressed steel tray: what is brought to the bench is taken out of it, what is made goes into it"""
    t = Thing('tray'); m = PAINT(0x70403a, chips=.9, cw=.003, rough=(.3, .5)); inn = PAINT(0x5c6462, chips=1.0, cw=.003); W, D, H = .30, .21, .042
    t.box((W, D, .003), inn, (0, 0, 0), b=.001)
    for s in (-1, 1): t.box((W, .003, H), m, (0, s * D / 2, 0), (-8 * s, 0, 0), b=.001); t.box((.003, D, H), m, (s * W / 2, 0, 0), (0, 8 * s, 0), b=.001)
    t.tube([(x * (W / 2 + .006), y * (D / 2 + .006), H) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .003, m, 8, cyc=True, smooth=False); rng = random.Random(3); st, br = STEEL(0xa6abad), BRASS()
    for _ in range(9): screwy(t, rng.choice((st, br)), .004, .028, (rng.uniform(-.13, -.04), rng.uniform(.02, .085), .007), (90, 0, rng.uniform(0, 360)))
    t.lathe([(.007, 0), (.012, 0), (.012, .002), (.007, .002)], st, (.09, .06, .003), n=14); t.finish(512, 64, 2)
@thing
def mug():
    t = Thing('mug'); m = PAINT(0xc9c2ae, chip=0x1c1c20, chips=.42, cw=.002, rough=(.12, .25), grime=.45); m2 = PAINT(0x27405a, chip=0x1c1c20, chips=.6, cw=.002, rough=(.12, .25))
    t.lathe([(0, 0), (.034, 0), (.037, .004), (.038, .076)], m, n=30); t.lathe([(.038, .076), (.0398, .079), (.0385, .081), (.036, .079)], m2, n=30); t.lathe([(.036, .079), (.035, .03)], m, n=30); t.lathe([(0, .062), (.0358, .062)], mat('leather_white', 0x1d0f07, 1, rough=(.05, .08), grime=0), n=30)
    t.tube([(.036, 0, .066), (.058, 0, .068), (.066, 0, .045), (.056, 0, .020), (.036, 0, .018)], .0042, m, 10); t.finish(256, 48, 2)
@thing
def nailtin():
    t = Thing('nailtin'); im = Image.new('RGB', (640, 150), (150, 48, 34)); d = ImageDraw.Draw(im); d.rectangle((0, 18, 640, 26), fill=(214, 200, 160)); d.rectangle((0, 124, 640, 132), fill=(214, 200, 160)); f = font('alagard.ttf', 60)
    for x in (40, 360): d.text((x, 42), 'NAILS', fill=(224, 212, 176), font=f)
    rng = random.Random(8)
    for _ in range(240): x, y = rng.uniform(0, 640), rng.uniform(0, 150); q = rng.uniform(1, 6); d.ellipse((x, y, x + q, y + q * .7), fill=rng.choice(((96, 70, 52), (120, 106, 92), (74, 40, 30))))
    R, H, n = .038, .058, 28; P = []; tn = STEEL(0x9a9c98, rough=(.25, .45))
    for i in range(n + 1): a = i / n * 2 * PI; P += [(math.cos(a) * R, math.sin(a) * R, z) for z in (.003, H - .003)]
    me = bpy.data.meshes.new('l'); me.from_pydata(P, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]); u = me.uv_layers.new(name='face')
    for p in me.polygons:
        for j, li in enumerate(p.loop_indices): i = p.index; u.data[li].uv = ((i + (1 if j in (1, 2) else 0)) / n, 1 if j in (2, 3) else 0)
    t.put(me, mat('leather_white', rough=(.35, .35), img=im)); t.lathe([(R, .003), (R + .0014, .002), (R, 0), (0, 0)], tn, n=n); t.lathe([(R, H - .003), (R + .0015, H - .001), (R, H), (R - .0015, H - .001), (R - .0015, .004)], tn, n=n); iron = IRON(0x7a7d80, metal=1, rough=(.3, .5))
    for i in range(64): a, r = rng.uniform(0, 6.28), R * .86 * rng.random() ** .5; t.lathe([(0, 0), (.0015, .002), (.0015, .068), (.0039, .069), (.0039, .0705), (0, .071)], iron, (math.cos(a) * r * .7, math.sin(a) * r * .7, .004), (math.sin(a) * r * 420, -math.cos(a) * r * 420 * -1 if False else math.cos(a) * r * 420, 0), 7)
    t.finish(512, 64, 2)
@thing
def curls():
    """what the plane left"""
    t = Thing('curls'); rng = random.Random(12)
    for i in range(9):
        w, r, n, tw = rng.uniform(.010, .020), rng.uniform(.006, .012), 22, rng.uniform(1.4, 2.6); P, F = [], []
        for k in range(n + 1): a = k / n * tw * 2 * PI; q = r * (1 - .42 * k / n); P += [(math.cos(a) * q, s * w / 2 + k / n * w * .9, math.sin(a) * q) for s in (-1, 1)]
        F = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(n)]; me = bpy.data.meshes.new('c'); me.from_pydata(P, [], F); x, y = rng.uniform(-.10, .10), rng.uniform(-.06, .06); t.put(me, WOOD(rng.choice((0xd6ab72, 0xe0bb84, 0xcb9c62)), .4, chip=None, grime=.2), (x, y, r * .95), (rng.uniform(-14, 14), 0, rng.uniform(0, 360)))
    rngs = [(rng.gauss(0, .07), rng.gauss(0, .045)) for _ in range(150)]; m = WOOD(0xdcb67c, .4, chip=None, grime=.1)
    for x, y in rngs: t.box((rng.uniform(.002, .006), rng.uniform(.001, .0022), .0006), m, (x, y, .0002), (0, rng.uniform(-12, 12), rng.uniform(0, 360)), b=0)
    t.finish(256, 40, 2)
@thing
def notes():
    """a working drawing and a list, taped up"""
    t = Thing('notes'); rng = random.Random(2); im = Image.new('RGB', (440, 320), (62, 88, 118)); d = ImageDraw.Draw(im); w = (206, 216, 222)
    for x in range(0, 440, 20): d.line([(x, 0), (x, 320)], fill=(74, 100, 130))
    for y in range(0, 320, 20): d.line([(0, y), (440, y)], fill=(74, 100, 130))
    for q in ((60, 70, 250, 210), (66, 76, 244, 204), (290, 70, 380, 210)): d.rectangle(q, outline=w, width=2)
    for x in range(90, 240, 30): d.line([(x, 76), (x, 204)], fill=w, width=1)
    d.line([(60, 236), (250, 236)], fill=w); d.line([(60, 230), (60, 242)], fill=w); d.line([(250, 230), (250, 242)], fill=w); d.line([(66, 204), (244, 76)], fill=w); [hand(d, 280, 236 + k * 18, 110, w, rng, 7) for k in range(3)]; d.rectangle((6, 6, 433, 313), outline=w)
    tp = mat('leather_white', 0xc9b98c, .2, rough=(.5, .6), grime=.2)
    def sheet(im, W, H, at, rz):
        n = 6; P = [((i / n - .5) * W, -.0012 - .006 * (max(0, abs(i / n - .5) - .3) * 5) ** 2 * (1 - j / n), (j / n - .5) * H) for j in range(n + 1) for i in range(n + 1)]; me = bpy.data.meshes.new('s'); me.from_pydata(P, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]); u = me.uv_layers.new(name='face')
        for l in me.loops: u.data[l.index].uv = (l.vertex_index % (n + 1) / n, l.vertex_index // (n + 1) / n)
        t.put(me, mat('leather_white', rough=(.8, .8), img=im), at, (0, rz, 0)); s = math.sin(rad(rz)); [t.box((.034, .0008, .013), tp, (at[0] + x * W * .42, at[1] - .002, at[2] + H * .47 - x * W * .42 * s), (0, rz + x * 24, 0), b=0) for x in (-1, 1)]
    sheet(im, .16, .116, (0, 0, .09), 2.5); li = Image.new('RGB', (200, 290), (216, 206, 180)); d = ImageDraw.Draw(li); [d.line([(0, y), (200, y)], fill=(168, 178, 190)) for y in range(40, 290, 22)]; d.line([(28, 0), (28, 290)], fill=(190, 110, 100))
    for k in range(9): hand(d, 36, 52 + k * 22, rng.uniform(60, 140), (38, 40, 62), rng, 12, 2)
    d.line([(34, 76), (150, 74)], fill=(150, 40, 34), width=3); d.line([(34, 120), (130, 119)], fill=(150, 40, 34), width=3); sheet(li, .074, .107, (-.02, -.001, -.045), -3); t.finish(512, 72, 1)

# ------------------------------------------------------------------ the glass and what is behind it
@thing
def window():
    t = Thing('window'); m = PAINT(0x3d4644, chips=.7, cw=.004); x0, x1, z0, z1, Y = .66, 1.24, .15, .78, .385; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for x in (x0 + .012, x1 - .012, cx): t.box((.024 if x != cx else .016, .05, z1 - z0), m, (x, Y + .02, z0), b=.002)
    for z in (z0, z1 - .024, cz + .06): t.box((x1 - x0, .05, .024 if z != cz + .06 else .014), m, (cx, Y + .02, z), b=.002)
    t.box((x1 - x0 + .06, .075, .018), m, (cx, Y - .015, z0 - .016), b=.003); t.bolts([(x, Y - .006, z) for x in (x0 + .012, x1 - .012) for z in (z0 + .08, cz, z1 - .08)], .004, STEEL(), (90, 0, 0)); t.finish(512, 56, 2)
@thing
def beyond():
    """the passage on the other side: concrete, a run of pipe, a door left ajar, one tube still lit"""
    t = Thing('beyond'); c = mat('concrete_slab_wall', 0x77776f, 2.6, con=1.1, own=.4, rough=(.7, .9), grime=.6, streak=.8, ao=.4); f = mat('granular_concrete', 0x4c4a46, 1.6, con=1.2, rough=(.4, .7), grime=.5); Y = .51
    t.box((5, .1, 3.0), c, (1.4, Y + 1.75, -1.0), b=0); t.box((5, 1.8, .1), f, (1.4, Y + .9, -1.05), b=0); t.box((5, 1.8, .1), c, (1.4, Y + .9, 1.55), b=0); t.box((.1, 1.8, 3), c, (-.6, Y + .9, -1.0), b=0); t.box((.1, 1.8, 3), c, (3.6, Y + .9, -1.0), b=0)
    p = PAINT(0x8a4a36, chips=.7); q = PAINT(0x7c8380, chips=.6); far = Y + 1.62
    for z, r, m in ((.44, .040, p), (.345, .024, q), (.29, .016, q)): t.tube([(-.5, far, z), (3.5, far, z)], r, m, 12, smooth=False); [t.lathe([(r, 0), (r + .012, 0), (r + .012, .03), (r, .03)], IRON(), (x, far, z), (0, 90, 0), 12) for x in (.95, 1.42, 2.4)]
    t.tube([(1.30, far, .345), (1.30, far, .10), (1.30, far - .02, -.9)], .02, q, 10); t.lathe([(.05, 0), (.058, .006), (.05, .012), (.042, .006), (.05, 0)], PAINT(0xa03226), (1.30, far - .05, .02), (90, 0, 0), 20); t.rod(.006, .06, IRON(), (1.30, far - .06, .02), (90, 0, 0), 8); [t.box((.1, .008, .008), PAINT(0xa03226), (1.30, far - .055, .016), (0, a, 0), b=0) for a in (0, 90)]
    d = PAINT(0x66766e, chips=.6, streak=.5); fr = IRON(0x3a3f3e); X = 1.80; t.box((.70, .06, 1.42), d, (X, far + .08, -1.0), b=.008); [t.box((.56, .02, .34), PAINT(0x5a6962), (X, far + .045, z), b=.006) for z in (-.42, -.86)]; t.lathe([(.075, 0), (.105, 0), (.105, .016), (.09, .024), (.075, .016)], fr, (X, far + .05, .10), (90, 0, 0), 26); t.lathe([(0, 0), (.076, 0)], mat('leather_white', glow=0xffd9a0), (X, far + .042, .10), (90, 0, 0), 26); t.bolts([(X + .09 * math.cos(a), far + .026, .10 + .09 * math.sin(a)) for a in [k * PI / 4 for k in range(8)]], .006, STEEL(), (90, 0, 0))
    t.box((.86, .1, .06), fr, (X, far + .06, .42), b=.005); [t.box((.07, .1, 1.46), fr, (X + s_ * .39, far + .06, -1.0), b=.005) for s_ in (-1, 1)]; hz = Image.new('RGB', (320, 40), (26, 25, 24)); dd = ImageDraw.Draw(hz); [dd.polygon([(x, 0), (x + 20, 0), (x, 40), (x - 20, 40)], fill=(188, 150, 44)) for x in range(-20, 360, 40)]; t.plate(.84, .055, mat('leather_white', rough=(.6, .6), img=hz), (X, far + .008, .45)); t.box((.03, .03, .16), fr, (X - .26, far + .02, -.12), b=.004); t.rod(.012, .10, BRASS(), (X - .26, far - .04, -.05), (0, 90, 0), 10)
    t.box((.16, .06, .24), PAINT(0x8d9390, chips=.5), (1.10, far + .1, -.10), b=.006); t.lathe([(0, 0), (.006, .0), (.006, .012), (0, .014)], mat('leather_white', glow=0xff5a30), (1.07, far + .07, .09), (90, 0, 0), 10); t.finish(1024, 72, 1, maxedge=.5)
@thing
def tube():
    """the passage's light"""
    t = Thing('tube'); t.box((.9, .10, .05), PAINT(0xb9bab2, chips=.4), (0, 0, 0)); t.lathe([(0, 0), (.014, 0), (.014, .84), (0, .84)], mat('leather_white', glow=0xe8f4ff), (-.42, 0, -.022), (0, 90, 0), 12); t.finish(128, 24, 2)

# ------------------------------------------------------------------ the pieces in the hand (y up in the game: each round its own working point, see src/craft/tables/games)
def stockmat(c, z=0, **k): return turn(mat('coated_pine_02', c, .55, **{**dict(con=.95, own=.35, rough=(.5, .75), chip=0xe9cd98, chips=.35, cw=.003, grime=.2, ao=.03), **k}), z)
@thing
def stock(): t = Thing('stock'); t.box((.60, .116, .024), stockmat(0xc09a62), (0, 0, -.024), b=.0016); t.finish(1024, 96, 1, maxedge=9)
@thing
def batten(): t = Thing('batten'); t.box((.112, .30, .024), stockmat(0xb1854e, 90), (0, 0, -.024), b=.0016); t.finish(1024, 96, 1, maxedge=9)
@thing
def cutend():
    """the end of a board just cut: rings across it"""
    im = Image.new('RGB', (456, 92), (226, 190, 132)); d = ImageDraw.Draw(im); rng = random.Random(3)
    for r in range(30, 700, 9): c = rng.randint(-10, 10); d.ellipse((150 - r * 1.5, 190 - r, 150 + r * 1.5, 190 + r), outline=(196 + c, 152 + c, 96 + c), width=rng.choice((1, 2, 2, 3)))
    for _ in range(420): x = rng.uniform(0, 456); d.line([(x, rng.uniform(0, 92)), (x + 1, rng.uniform(0, 92))], fill=(214, 176, 118) if rng.random() < .5 else (236, 204, 150))
    t = Thing('cutend'); m = mat('leather_white', rough=(.9, .95), img=im)
    for s_ in (-1, 1): t.plate(.114, .023, m, (s_ * .0008, 0, -.012), (0, 0, 90 * s_))
    t.finish(256, 64, 1)
@thing
def hookstop():
    """the bench hook the board is held against: maple, scored by a thousand cuts"""
    t = Thing('hookstop'); m = WOOD(0xb08e60, .5, chips=.7, cw=.006); m2 = WOOD(0xa38255, .5, chips=.8, cw=.006); t.box((.270, .200, .018), m, (0, 0, 0), b=.003); t.box((.234, .028, .028), m2, (-.018, .086, .016), b=.003); t.box((.270, .020, .046), m2, (0, -.108, -.031), b=.003); dk = BLACK(0x3a281a, rough=(.9, 1), grime=0); rng = random.Random(8)
    for k in range(16): L = rng.uniform(.03, .13); t.box((.0011, L, .0008), dk, (.099 + rng.gauss(0, .0035) if k > 4 else rng.uniform(-.06, .09), .068 - L / 2 + rng.uniform(-.01, .004), .0176), (0, 0, rng.gauss(0, 2.5)), b=0)
    [t.box((.0014, .029, .010), dk, (.099 + x, .086, .0345), (0, 0, 0), b=0) for x in (-.004, .001, .005)]; br = BRASS(); [t.lathe([(0, .0012), (.0042, .0012), (.005, .0002)], br, (x, .086, .044), n=14) for x in (-.11, 0, .074)]; [t.box((.0074, .0012, .0006), dk, (x, .086, .0449), (0, 0, a), b=0) for x, a in ((-.11, 20), (0, 75), (.074, -40))]; t.finish(512, 72, 2)
@thing
def nail():
    t = Thing('nail'); m = STEEL(0xa9adaf, rough=(.2, .4), grime=.35); t.lathe([(0, -.076), (.0008, -.0725), (.0025, -.065)] + [(.0025, -.065 + i * .0026) for i in range(1, 21)] + [q for i in range(4) for q in ((.0025, -.011 + i * .0022), (.0029, -.0104 + i * .0022), (.0025, -.0094 + i * .0022))] + [(.0027, -.0026), (.0068, -.0016), (.0072, -.0004), (.0064, .0004), (0, .0006)], m, n=14); t.finish(128, 40, 2)
@thing
def saw_blade():
    """the plate of the hand saw: teeth on z = 0, running away from the unit; ground bright low down, dull toward the back"""
    t = Thing('saw_blade'); L0, L1, pit, dep = .012, -.398, .0046, .0032; n = int((L0 - L1) / pit); pts = []
    for i in range(n): y = L0 - i * pit; pts += [(y, dep), (y - pit * .30, 0)]
    pts += [(L1, dep), (L1, .046), (L1 + .004, .050), (L0, .096)]; m = STEEL(0xb9bec1, rough=(.14, .32), grime=.25, con=.55, chip=0xd9dde0, chips=.5, cw=.003); over(m, 0x6c4a34, lambda N, Lk, tc: band(N, Lk, tc), .55); t.ext([(-a, b) for a, b in pts], .0011, m, b=0)
    im = Image.new('RGBA', (300, 100), (0, 0, 0, 0)); t.finish(1024, 80, 1, angle=20)
def band(N, L, tc):
    """a little brown along the back of the blade only"""
    def m(op, a, b=0.0):
        x = N.new('ShaderNodeMath'); x.operation = op
        for i, q in enumerate((a, b)):
            if hasattr(q, 'links'): L(q, x.inputs[i])
            else: x.inputs[i].default_value = q
        return x.outputs[0]
    s = N.new('ShaderNodeSeparateXYZ'); L(tc, s.inputs[0]); n = N.new('ShaderNodeTexNoise'); L(tc, n.inputs['Vector']); n.inputs['Scale'].default_value = 60; n.inputs['Detail'].default_value = 5; back = m('ADD', .0938, m('MULTIPLY', s.outputs[1], -.112)); d = m('SUBTRACT', back, s.outputs[2]); return m('MAXIMUM', m('MINIMUM', m('SUBTRACT', m('MULTIPLY', n.outputs[0], 1.9), m('MULTIPLY', d, 90.0)), 1.0), 0.0)
def refit():
    """the found saw's handle on our blade, and the found hammer, each round the point it works by (see src/craft/tables/games)"""
    d = dict(np.load(f'{WORK}/saw0.npz')); v, i = d['v'].astype(float), d['i'].reshape(-1, 3); c = v[i].mean(1); flat = np.abs(v[i][:, :, 0]).max(1) < .0032; i = i[~flat]; used, j = np.unique(i, return_inverse=True); a = rad(8.2); s = .80; q = np.stack([v[:, 2] + .14, v[:, 1] - .035], 1); u, w = q[:, 0] * math.cos(a) + q[:, 1] * math.sin(a), -q[:, 0] * math.sin(a) + q[:, 1] * math.cos(a); n = d['n'].astype(float); nu, nw = n[:, 2] * math.cos(a) + n[:, 1] * math.sin(a), -n[:, 2] * math.sin(a) + n[:, 1] * math.cos(a)
    d['v'] = np.stack([-v[:, 0] * s * .92, w * s, -u * s - .029], 1).astype(np.float32)[used]; d['n'] = np.stack([-n[:, 0], nw, -nu], 1).astype(np.float32)[used]; d['u'] = d['u'][used]; d['i'] = j.reshape(-1).astype(np.uint32); np.savez(f'{WORK}/saw_grip.npz', **d); print('THING saw_grip', len(d['i']) // 3, d['v'].min(0).round(3), d['v'].max(0).round(3))
    d = dict(np.load(f'{WORK}/hammer0.npz')); v, n = d['v'], d['n']; d['v'] = np.stack([-v[:, 2], v[:, 0] + .0562, .262 - v[:, 1]], 1).astype(np.float32); d['n'] = np.stack([-n[:, 2], n[:, 0], -n[:, 1]], 1).astype(np.float32); np.savez(f'{WORK}/hammer.npz', **d); print('THING hammer', d['v'].min(0).round(3), d['v'].max(0).round(3))

# ------------------------------------------------------------------ found (Poly Haven, CC0)
FOUND = {
    'vise': dict(src='bench_vice_01', only='bench_vice', tris=3000, size=1024), 'plane': dict(src='hand_plane_no4', tris=3200, size=512), 'oilcan': dict(src='small_oil_can_01', tris=2600, size=512, turn=180),
    'lamp': dict(src='desk_lamp_arm_01', tris=7000, size=512), 'tin_a': dict(src='can_rusted', tris=1500, size=512, turn=30), 'tin_b': dict(src='oil_tin', tris=1100, size=512, turn=-20), 'spray': dict(src='spray_paint_bottles', tris=1800, size=512, turn=20),
    'cage': dict(src='caged_hanging_light', tris=2600, size=256), 'spanner': dict(src='combination_wrench', tris=700, size=256), 'pipewrench': dict(src='pipe_wrench', tris=1800, size=512), 'hacksaw': dict(src='rusted_hacksaw', tris=1500, size=512), 'drill': dict(src='vintage_hand_drill', tris=3000, size=512), 'driver': dict(src='screwdrivers_02', only='_a$|01$', tris=900, size=256),
    'roll': dict(src='medical_tape', tris=600, size=256), 'pad': dict(src='office_notepads', only='yellow_pad', tris=60, size=256), 'toolbox': dict(src='metal_toolbox', tris=3200, size=512), 'socket': dict(src='modular_electric_cables', only='cable_plug_covered$', tris=700, size=256), 'pipe_l': dict(src='modular_electric_cables', only='cable_straight_long', tris=500, size=128),
    'hammer0': dict(src='wooden_hammer_01', tris=2600, size=512), 'saw0': dict(src='handsaw_wood', tris=2548, size=1024), 'pliers0': dict(src='pliers', tris=1500, size=256)}
if __name__ == '__main__':
    want = sys.argv[1:] or [*T, *FOUND, 'refit']
    for n in want: refit() if n == 'refit' else T[n]() if n in T else found(n, **FOUND[n])
