"""
THE UI'S ICONS ARE THE GAME'S THINGS. Wherever an item exists it is that item's own model (public/models/bl); what is no item
(a siren, a wound, a form) is modelled in ./iconset*.py or here. All of them are lit like the crafted items and go through
the same finish (./stylepass.py: flat tones, clean edges, one dark line). This renders the paint without its light, the way each
sample faces and what it belongs to, for the four steps of its sway; ./itemicons_pack.py draws the sheets from that.
  python itemicons.py            everything ($SHARD=0/2 renders half, $TEST=<dir> a test sheet, $ONLY=a,b just those)
"""
import sys, os, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from uikit import *
reset(8)
import platekit as pk, blkit as B
from itempass import *
from iconset import I, ROOT_
from iconset3 import REAL
from iconset4 import NEW
from PIL import Image
from mathutils import Matrix
SIZES = (16, 20, 32, 48, 72); TABS = ['speaker', 'crt', 'camera', 'switches', 'reel', 'skull', 'keycap', 'moon']; SWAY = (15, 0, 1, 2); R = 288; BL = os.path.join(ROOT_, 'public', 'models', 'bl'); TEST = os.environ.get('TEST'); ONLY = [x for x in os.environ.get('ONLY', '').split(',') if x]; TMP = os.environ.get('OUT', '/tmp/itemicons'); os.makedirs(TMP, exist_ok=True)
# icon -> the item it is; (yaw, tilt towards the eye, roll) where the thing shows itself better turned
ITEM = dict(wrench='wrench', lamp='lantern', jar='specimen_jar', bolt='fuse', crate='kit_crate', spool='thread', medkit='first_aid_kit', pot='soup_pot', pail='bucket', mug='mug', pills='painkillers', cage='trap_box_item', camp='tarp', gear='multimeter', lattice='relay_board',
  pack='backpack_crafted', camera='camera_polaroid', hammer='hammer', tin='canned_beans', bottle='water_bottle', drop='water_pouch', cold='cold_pack', bandage='bandage', moon='candle', shard='glass_shard', splint='splint', knife='knife_hunting', saw='saw', needle='suture_needle', food='beans_open', water='canteen',
  sleep='sleeping_bag_item', dagger='shiv', cloud='umbrella', ale='whiskey', crystal='wallpaper_ear', weight='feed_sack', club='spiked_club', sun='!set_burner', flag='!traffic_cone', bell='whistle', laurel='wrist_monitor', hourglass='cigarettes', wilt='dandelion', bin='!trash_can', notes='sticky_notes', tools='toolbox_item', bed='!sink_bathroom', photo='binoculars')
del ITEM['bed'], ITEM['photo']; SAME = dict(back='door'); RIG = ['crouch', 'crawl', 'vault', 'lift', 'putdown', 'push', 'toss']; POSES = os.environ.get('POSES', '/tmp/iconposes')
ALL = [n for n in json.load(open(os.path.join(ROOT_, 'public', 'art', 'icons', 'icons.json')))['names']]; ALL += [n for n in ('bin', 'notes', 'tools', 'pstatus', 'pmap', 'ptasks', 'pmail', 'psettings') if n not in ALL]

# ------------------------------------------------------------------------------------------------ the light the items are drawn in
sc = bpy.context.scene; pk.studio(int(os.environ.get('SPP', 10)), key=0, fill=0); [bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects) if o.type == 'LIGHT']
bg = sc.world.node_tree; [bg.links.remove(l) for k in (0, 1) for l in list(bg.nodes['Background'].inputs[k].links)]; bg.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); bg.nodes['Background'].inputs[1].default_value = 1.0
def sun(d, e, c, ang): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = c; l.angle = ang; o = link(bpy.data.objects.new('s', l)); o.rotation_euler = V(*d).to_track_quat('Z', 'Y').to_euler()
# (plain white from everywhere: the paint itself and the dark of its folds; the light is drawn by stylepass.py)
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.clip_end = 3000; r_ = sc.render; r_.resolution_x = r_.resolution_y = R; r_.resolution_percentage = 100

# ------------------------------------------------------------------------------------------------ what is no item: the wounds, on an arm in its torn sleeve
mix_ = lambda c, h, m: c + (np.array(srgb(h)) - c) * np.clip(np.asarray(m, float), 0, 1)[:, None]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a + 1e-9), 0, 1))
def lit(name, **kw):
    m = B.material(name, **kw); nt = m.node_tree; em = next(n for n in nt.nodes if n.type == 'EMISSION'); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); p = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(em.inputs['Color'].links[0].from_socket, p.inputs['Base Color']); p.inputs['Roughness'].default_value = 0.42; nt.links.new(p.outputs[0], out.inputs['Surface']); return m
FLESH = lit('flesh', grain=(0.5, 0.08), ao=(4, 0.5))
def nz_(g, s, q): return B.nz(g, s, q)
def limb(paint, push=None, extra=(), hole=0.90, **_):
    """a piece of the yellow suit torn open on the skin under it; paint(u, v, c, g) works on that skin, u across and v up, -1..1"""
    n = 74; ax = np.linspace(-1, 1, n); bm_v = []; bm_f = []
    for i, y in enumerate(ax):
        for x in ax: e = 1 + 0.035 * math.sin(x * 9 + y * 4) + 0.03 * math.sin(y * 11 - x * 5); sq = 1 - 0.16 * (abs(x) * abs(y)) ** 2; bm_v.append((x * 33 * e * sq, y * 33 * e * sq, 13 * (1 - 0.55 * (x * x + y * y) / 2)))
    for i in range(n - 1):
        for j in range(n - 1): q = i * n + j; bm_f.append((q, q + 1, q + n + 1, q + n))
    m = len(bm_v); rim = [j for j in range(n)] + [i * n + n - 1 for i in range(1, n)] + [(n - 1) * n + j for j in range(n - 2, -1, -1)] + [i * n for i in range(n - 2, 0, -1)]
    for q in rim: x, y, z = bm_v[q]; bm_v.append((x * 0.96, y * 0.96, z - 9))
    for k in range(len(rim)): p, q = k, (k + 1) % len(rim); bm_f.append((rim[p], m + p, m + q, rim[q]))
    o = B.obj('patch', bm_v, bm_f); g = get_co(o)
    def uvr(g): u, v = g[:, 0] / 33, g[:, 1] / 33; an = np.arctan2(v, u); return u, v, np.maximum(np.abs(u) ** 1.0 * 0.96, np.abs(v)) * 0.35 + np.hypot(u, v) * 0.65 + 0.05 * np.sin(an * 7 + 1) + 0.035 * np.sin(an * 13) - hole
    u, v, e = uvr(g); d = np.where(e > 0, 3.4 * sm(0.0, 0.03, e) - 0.8 * np.sin((g[:, 0] + g[:, 1]) * 0.35) * sm(0.05, 0.2, e), 0.0)
    if push is not None: d = d + np.where(e <= 0, push(u + 0.1, v, g), 0)
    g[:, 2] += d; set_co(o, g); recalc(o)
    def col(g, n_):
        u, v, e = uvr(g); c = np.tile(np.array(srgb(0xb8826a)), (len(g), 1)) * (1 + 0.06 * nz_(g, 0.12, 3))[:, None]; c = mix_(c, 0x9a5c4a, sm(0.05, 0.45, nz_(g, 0.10, 8)) * 0.45); c = mix_(paint(u + 0.1, v, np.array(c), g), 0x4a2018, sm(-0.10, 0.0, e) * 0.6)
        y = np.tile(np.array(srgb(0xb48a24)), (len(g), 1)); y = mix_(y, 0x745212, sm(0.05, 0.4, nz_(g, 0.16, 6)) * 0.6); y = mix_(y, 0xe0be5c, sm(0.05, 0.0, e) * 0.8); y = mix_(y, 0x5a1412, (nz_(g, 0.11, 21) > 0.22) * sm(0.35, 0.0, e) * 0.85); return np.clip(np.where((e > 0)[:, None], y, c), 0, 1)
    B.paint(o, col); give(o, FLESH); shade(o, 0.7); return [o, *extra]
RED, DRK, RAW, FAT = 0x8c0e10, 0x3a0408, 0xb8302a, 0xe0b088
def runs(u, v, c, x0, seed=1, n=4, w=0.05, L=1.0):
    """blood that has run down from the wound"""
    rnd = random.Random(seed)
    for _ in range(n): x = x0 + rnd.uniform(-0.28, 0.28); l = L * rnd.uniform(0.5, 1.0); c = mix_(c, RED, (np.abs(u - x - 0.03 * np.sin(v * 7)) < w * (0.7 + 0.5 * rnd.random())) * (v < 0.1) * (v > -l))
    return c
def tubep(pts, r, col, mat=None): o = B.sweep('t', pts, lambda t: [(math.cos(a) * r, math.sin(a) * r) for a in np.linspace(0, math.tau, 7, endpoint=False)], n=max(4, len(pts) * 3)); B.paint(o, lambda g, n: np.tile(np.array(srgb(col)), (len(g), 1))); give(o, mat or FLESH); shade(o, 0.9); return o
W = {}
def wound(f): W[f.__name__] = f; return f
@wound
def claw():
    ln = lambda u, v: np.minimum.reduce([np.abs(u - 0.12 - 0.26 * k - 0.28 * v) + np.maximum(0, np.abs(v) - 0.72 + 0.08 * abs(k)) * 2 for k in (-1, 0, 1)])
    return limb(lambda u, v, c, g: mix_(mix_(mix_(runs(u, v, c, 0.05, 4, 5, 0.035), 0xa04038, sm(0.16, 0.08, ln(u, v)) * 0.8), RED, ln(u, v) < 0.095), DRK, ln(u, v) < 0.045), lambda u, v, g: -2.4 * sm(0.07, 0.0, ln(u, v)) + 0.8 * sm(0.14, 0.09, ln(u, v)) * sm(0.05, 0.08, ln(u, v)))
@wound
def gash():
    e = lambda u, v: np.sqrt(((u - 0.12) / 0.52) ** 2 + ((v - 0.08 - 0.18 * u) / 0.34) ** 2)
    return limb(lambda u, v, c, g: mix_(mix_(mix_(mix_(runs(u, v, c, 0.12, 2, 6, 0.045), 0xa84a3c, e(u, v) < 1.35), FAT, e(u, v) < 1.08), RAW, e(u, v) < 0.88), DRK, (e(u, v) < 0.5) | ((e(u, v) < 0.86) & (np.sin(g[:, 0] * 1.3) > 0.75))), lambda u, v, g: -4.2 * sm(1.0, 0.2, e(u, v)) + 1.4 * sm(1.4, 1.1, e(u, v)) * sm(0.9, 1.05, e(u, v)))
@wound
def razor():  # one clean cut, long and open in the middle
    e = lambda u, v: np.where(np.abs(u - 0.1) < 0.74, np.abs(v - 0.02 - 0.42 * u) / (0.03 + 0.17 * np.clip(1 - ((u - 0.1) / 0.74) ** 2, 0, 1)), 9.0)
    return limb(lambda u, v, c, g: mix_(mix_(mix_(runs(u, v, c, 0.14, 6, 5, 0.05), 0xa84a3c, e(u, v) < 1.9), RED, e(u, v) < 1.25), DRK, e(u, v) < 0.6), lambda u, v, g: 1.5 * sm(2.2, 1.4, e(u, v)) - 4.0 * sm(1.1, 0.2, e(u, v)))
@wound
def teeth():  # two rows of a jaw that is not quite the right shape
    P = [(0.10 + 0.56 * math.cos(a), sg * (0.20 + 0.44 * math.sin(a))) for sg in (-1, 1) for a in np.linspace(0.12, math.pi - 0.12, 6)]; ln = lambda u, v: np.minimum.reduce([np.hypot(u - x, v - y) for x, y in P]); q = lambda u, v: np.hypot((u - 0.10) / 0.78, v / 0.78)
    return limb(lambda u, v, c, g: mix_(mix_(mix_(mix_(runs(u, v, c, 0.14, 7, 5, 0.03), 0x7a3a4c, sm(1.15, 0.7, q(u, v)) * 0.55), 0xc0463c, ln(u, v) < 0.150), RED, ln(u, v) < 0.115), DRK, ln(u, v) < 0.080), lambda u, v, g: 2.2 * sm(1.1, 0.5, q(u, v)) - 5.0 * sm(0.11, 0.0, ln(u, v)))
@wound
def bruise():
    q = lambda u, v, g: np.hypot((u - 0.12) / 0.66, (v - 0.05) / 0.66) + 0.22 * nz_(g, 0.13, 5)
    return limb(lambda u, v, c, g: mix_(mix_(mix_(mix_(c, 0x9a8a3a, sm(1.25, 0.95, q(u, v, g)) * 0.75), 0x7a4a6a, sm(1.0, 0.8, q(u, v, g)) * 0.9), 0x3e2450, sm(0.7, 0.45, q(u, v, g))), 0x6a1c34, sm(0.32, 0.2, q(u, v, g)) * 0.8), lambda u, v, g: 2.2 * sm(1.0, 0.2, q(u, v, g)))
@wound
def fire():  # a burn
    q = lambda u, v, g: np.hypot((u - 0.12) / 0.70, (v - 0.05) / 0.70) + 0.28 * nz_(g, 0.12, 9); bl = lambda g: nz_(g, 0.30, 2)
    return limb(lambda u, v, c, g: mix_(mix_(mix_(mix_(c, 0xb84838, sm(1.3, 1.05, q(u, v, g))), RAW, q(u, v, g) < 0.95), 0xe8b078, (bl(g) > 0.26) & (q(u, v, g) < 0.95)), 0x1c1210, (q(u, v, g) < 0.62) & (bl(g) < 0.12)), lambda u, v, g: np.where(q(u, v, g) < 0.95, 2.0 * sm(0.2, 0.34, bl(g)) - 1.2, 0))
@wound
def germ():  # gone bad
    q = lambda u, v, g: np.hypot((u - 0.10) / 0.48, (v - 0.05) / 0.48) + 0.15 * nz_(g, 0.2, 5); vn = lambda u, v, g: np.abs(np.sin(np.arctan2((v - 0.05) * 0.4, u - 0.1) * 4 + 2.2 * nz_(g, 0.09, 3)))
    return limb(lambda u, v, c, g: mix_(mix_(mix_(mix_(mix_(c, 0xb0584a, sm(2.3, 1.1, q(u, v, g)) * 0.8), 0x3e2a44, (vn(u, v, g) < 0.20) & (q(u, v, g) < 2.5)), 0x8c2c2c, q(u, v, g) < 1.1), 0xb8b440, q(u, v, g) < 0.80), 0x4a4a18, (q(u, v, g) < 0.72) & (nz_(g, 0.5, 4) > 0.12)), lambda u, v, g: 5.0 * sm(1.7, 0.7, q(u, v, g)) - 2.4 * sm(0.7, 0.2, q(u, v, g)))
@wound
def bullet():
    q = lambda u, v: np.hypot((u - 0.12) / 0.30, (v - 0.12) / 0.30)
    return limb(lambda u, v, c, g: mix_(mix_(mix_(runs(u, v, c, 0.12, 3, 4, 0.05), 0x5a2430, sm(2.1, 1.2, q(u, v)) * 0.8), RAW, q(u, v) < 1.15), 0x120204, q(u, v) < 0.72), lambda u, v, g: 2.0 * sm(1.9, 1.1, q(u, v)) - 6.5 * sm(1.0, 0.4, q(u, v)))
@wound
def stitch():
    ln = lambda u, v: np.where(np.abs(u - 0.1) < 0.62, np.abs(v - 0.16 * np.sin(u * 3)), 9.0); th = []
    for k in range(5): x = (-0.48 + k * 0.24) * 33; y = 33 * 0.16 * math.sin((x / 33 + 0.1) * 3); th.append(tubep([(x - 1.5 + s * 2.4, y + s * 7.5, 13.4 - 2.2 * abs(s)) for s in (-1, 0, 1)], 1.35, 0x14100e))
    return limb(lambda u, v, c, g: mix_(mix_(c, 0xa04a40, ln(u, v) < 0.24), 0x5a1014, ln(u, v) < 0.07), lambda u, v, g: 1.4 * sm(0.3, 0.12, ln(u, v)) - 1.6 * sm(0.08, 0.0, ln(u, v)), extra=th)
def boneend(x, y, z, r, tip, ang):
    o = B.lathe('bn', [(0, 0), (r, 0), (r * 0.94, tip * 0.5), (r * 1.0, tip * 0.86), (r * 0.55, tip), (0, tip * 0.9)], 12); g = get_co(o); g[:, 1] += (g[:, 1] > tip * 0.8) * (nz_(g, 0.6, 3) * 7); set_co(o, g); B.paint(o, lambda g, n: mix_(mix_(np.tile(np.array(srgb(0xe6d8b4)), (len(g), 1)), 0xa88a5c, sm(0.0, 0.4, nz_(g, 0.4, 5)) * 0.6), RED, sm(5, 1, g[:, 1]) * 0.9)); give(o, FLESH); xform(o, M(T(x, y, z), RZ(ang))); shade(o, 0.6); return o
@wound
def fracture():
    q = lambda u, v: np.hypot((u - 0.05) / 0.42, (v - 0.1) / 0.42)
    return limb(lambda u, v, c, g: mix_(mix_(mix_(runs(u, v, c, 0.05, 5, 5, 0.045), 0x7a3a5a, sm(1.9, 1.2, q(u, v)) * 0.7), RAW, q(u, v) < 1.05), DRK, q(u, v) < 0.7), lambda u, v, g: 2.4 * sm(1.7, 0.9, q(u, v)) - 3 * sm(0.8, 0.2, q(u, v)), extra=[boneend(-2, 4, 10, 6.5, 24, -0.6)])
@wound
def bone(): return fracture()
@wound
def saw():  # what is left of a limb, end on
    q = lambda u, v, g: np.hypot((u - 0.1) / 0.62, v / 0.62) + 0.05 * nz_(g, 0.3, 2)
    return limb(lambda u, v, c, g: mix_(mix_(mix_(mix_(mix_(c, FAT, q(u, v, g) < 1.05), RAW, q(u, v, g) < 0.90), DRK, (q(u, v, g) < 0.88) & (nz_(g, 0.35, 5) > 0.18)), 0xe6d8b4, q(u, v, g) < 0.36), 0x6a1c18, q(u, v, g) < 0.16), lambda u, v, g: 3.0 * sm(1.1, 1.0, q(u, v, g)) - 2.0 * sm(0.95, 0.85, q(u, v, g)) + 3.5 * sm(0.4, 0.34, q(u, v, g)) - 4 * sm(0.18, 0.12, q(u, v, g)))
@wound
def blood():  # a transfusion bag, full
    o = quad = B.blob('bag', lambda x, y, z: (np.sign(x) * np.abs(x) ** 0.55 * 22, np.sign(y) * np.abs(y) ** 0.6 * 29, z * 8.5 * (1 - 0.35 * np.maximum(0, y))), 14)
    def col(g, n): c = np.tile(np.array(srgb(0x8c0c10)), (len(g), 1)); c = mix_(c, 0x4a0408, sm(0.1, -0.7, n[:, 0] * -0.6 + n[:, 1] * 0.5)); c = mix_(c, 0xd8c8b8, sm(17, 19, g[:, 1])); lb = (np.abs(g[:, 0]) < 12) & (g[:, 1] > -10) & (g[:, 1] < 10) & (g[:, 2] > 0); c = np.where(lb[:, None], np.array(srgb(0xe8e0cc)), c); c = np.where((lb & (np.abs(np.abs(g[:, 1]) - 4) < 1.1) & (np.abs(g[:, 0]) < 8.5))[:, None], np.array(srgb(0x3a3a3c)), c); return c
    B.paint(o, col); give(o, FLESH); shade(o, 0.9); L = [o, tubep([(-3, -28, 0), (-3, -36, 1), (4, -41, 3), (14, -38, 4), (22, -42, 4)], 1.8, 0x9a1014), tubep([(6, -28, 0), (6, -34, 1)], 2.6, 0xd8d0c0), tubep([(-7, 27, 0), (-6, 34, 0), (6, 34, 0), (7, 27, 0)], 1.5, 0xc8c0b0)]; return L

# ------------------------------------------------------------------------------------------------ the thing in front of the camera
def item(name):
    b = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(BL, (name[1:] if name[0] == '!' else 'item_' + name) + '.glb')); new = [o for o in bpy.data.objects if o not in b]; ms = [o for o in new if o.type == 'MESH']; bpy.context.view_layer.update()
    for o in ms:
        mw = o.matrix_world.copy(); o.parent = None; o.data.transform(mw); o.matrix_world.identity()
        for m in o.data.materials:
            for p in (m.node_tree.nodes if m and m.use_nodes else ()):
                if p.type == 'BSDF_PRINCIPLED': p.inputs['Metallic'].default_value = 0; p.inputs['Roughness'].default_value = 0.6; p.inputs['Specular IOR Level'].default_value = 0.25
                if p.type == 'TEX_IMAGE': p.interpolation = 'Closest'
    [bpy.data.objects.remove(o, do_unlink=True) for o in new if o.type != 'MESH']; return ms
def tame(obs):
    """a studio material under plain light: metal shows its own colour instead of a mirror's grey"""
    for o in obs:
        for m in o.data.materials:
            for p in (m.node_tree.nodes if m and m.use_nodes else ()):
                if p.type == 'BSDF_PRINCIPLED' and not p.inputs['Metallic'].is_linked: p.inputs['Metallic'].default_value = min(0.25, p.inputs['Metallic'].default_value)
    return obs
exec(open(os.path.join(HERE, 'passmats.py')).read())
NM, IM = normal_mat(), index_mat(1050, 1350); vl = bpy.context.view_layer
def three():
    a = pk._render(); keep = (sc.cycles.samples, sc.cycles.use_denoising, sc.view_settings.view_transform); sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Raw'; vl.material_override = NM; n = pk._render(); vl.material_override = IM; i = pk._render(); vl.material_override = None; sc.cycles.samples, sc.cycles.use_denoising, sc.view_settings.view_transform = keep
    return [(q * 255).round().astype(np.float32) for q in (a, n, i)]
def posed(n):
    """the real unit, photographed in the game (scripts/iconPoses.mjs)"""
    F = []
    for k in (0,) if TEST else range(4):
        k = 1 if TEST else k; g = lambda e: np.fromfile(f'{POSES}/{n}_{k}{e}', np.uint8); a = g('.rgba'); m = int(math.sqrt(len(a) // 4)); a, r = a.reshape(m, m, 4)[::-1].astype(np.float32), g('.nrm').reshape(m, m, 4)[::-1].astype(np.float32); at = (np.arange(R) * m / R).astype(int); a, r = a[at][:, at], r[at][:, at]
        i = np.zeros_like(a); i[a[..., 3] > 127] = np.array((5, 1, 128, 255), np.float32); F.append((a, r, i))
    return F
def fit(q, s):
    """to s x s samples a whole number to each pixel: nearest, so no two parts are ever mixed"""
    ss = max(4, 288 // s); at = ((np.arange(s * ss) + 0.5) * R / (s * ss)).astype(int); return q[at][:, at]
FLAT = {'back', 'play', 'coin', 'credit', 'map', 'letter', 'clipboard'}
POSE = json.load(open(os.path.join(HERE, 'itemicons.json'))) if os.path.exists(os.path.join(HERE, 'itemicons.json')) else {}
# the long thin things, thickened so many units (of 60) along their own skin: a drawn hammer has a handle one can hold
THIN = dict(hammer=2.6, wrench=1.0, knife=2.0, dagger=1.6, club=1.0, needle=1.2, saw=1.5, cloud=1.4, bell=1.6, thermo=1.2, splint=1.0, hourglass=0.0, spool=0.0)
def swell(obs, d):
    if d <= 0: return
    for o in obs:
        g = get_co(o); me = o.data; me.update(); nv = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('normal', nv); nv = nv.reshape(-1, 3); _, ix = np.unique(np.round(g, 3), axis=0, return_inverse=True); ix = ix.ravel(); q = np.zeros((ix.max() + 1, 3)); np.add.at(q, ix, nv); q /= np.maximum(1e-6, np.linalg.norm(q, axis=1, keepdims=True)); set_co(o, g + q[ix] * d)
def lay(x, y):
    """a long thing lies along the diagonal: how far to turn the picture, and its middle and half width then"""
    p = np.stack([x, y]); q = p - p.mean(1, keepdims=True); w, v = np.linalg.eigh(np.cov(q)); d = 0.0
    if w[0] < w[1] * 0.16: a = (math.atan2(v[1, 1], v[0, 1]) + math.pi / 2) % math.pi - math.pi / 2; d = (math.pi / 4 if a >= 0 else -math.pi / 4) - a
    c, s = math.cos(d), math.sin(d); X, Y = x * c - y * s, x * s + y * c; mx, my = (X.max() + X.min()) / 2, (Y.max() + Y.min()) / 2; return d, mx * c + my * s, -mx * s + my * c, max(np.ptp(X), np.ptp(Y)) / 2
def draw(n):
    global R; R = 432 if n in TABS else 288; r_.resolution_x = r_.resolution_y = R
    if n in RIG: return ink(n, posed(n))
    keep = set(bpy.data.objects); it = n in ITEM; obs = W[n]() if n in W else item(ITEM[n]) if it else tame([o for o in I[SAME.get(n, n)]() if o is not None]); bpy.context.view_layer.update()
    yaw, el, roll = POSE.get(n, [-0.12, 0.30, 0.0] if n in W else [-0.55, 0.62, 0.0] if it else [-0.42, 0.34, 0.0] if n in NEW else [-0.42 * (0.35 if n in FLAT else 1), 0.42, 0.0]); g = np.concatenate([get_co(o) for o in obs]); c = (g.min(0) + g.max(0)) / 2; k = 60 / np.abs(g - c).max(); z_ = np.sort(np.ptp(g, axis=0)); fat = np.where(np.ptp(g, axis=0) >= z_[2], 1.0, np.clip(0.34 * z_[2] / z_[1], 1.0, 2.0)) if it else np.ones(3); swell(obs, THIN.get(n, 0) / k); piv = link(bpy.data.objects.new('piv', None)); q0 = M(RZ(roll))
    for o in obs: xform(o, M(q0, np.diag([*(k * fat), 1.0]), T(*(-c)))); o.parent = piv; o.pass_index = pk.nid() % 4000
    g = np.concatenate([get_co(o) for o in obs]); a = yaw; x = g[:, 0] * math.cos(a) + g[:, 2] * math.sin(a); z = -g[:, 0] * math.sin(a) + g[:, 2] * math.cos(a); y = g[:, 1] * math.cos(el) - z * math.sin(el); dg, mx, my, wide = lay(x, y) if n not in W else (0.0, (x.max() + x.min()) / 2, (y.max() + y.min()) / 2, max(np.ptp(x), np.ptp(y)) / 2)
    cam.data.ortho_scale = wide * 2.06; cam.rotation_euler = (Matrix.Rotation(math.pi / 2 - el, 3, 'X') @ Matrix.Rotation(-dg, 3, 'Z')).to_euler(); cam.location = V(mx, math.sin(el) * 1200 + my * math.cos(el), math.cos(el) * 1200 - my * math.sin(el)); sc.render.pixel_aspect_x = sc.render.pixel_aspect_y = 1; F = []
    for f in (0,) if TEST else SWAY: piv.rotation_euler = (0, 0, yaw + (f if f < 8 else f - 16) / 16 * math.tau); vl.update(); F.append(three())
    [bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects) if o not in keep]; return ink(n, F)
def ink(n, F):
    """kept as rendered; ./itemicons_pack.py draws it (stylepass.py)"""
    raw = os.path.join(TMP, 'raw'); os.makedirs(raw, exist_ok=True); np.savez_compressed(f'{raw}/{n}.npz', lit=n in RIG, f=np.stack([np.stack([q.astype(np.uint8) for q in p]) for p in F]))
if __name__ == '__main__':
    i_, n_ = map(int, os.environ.get('SHARD', '0/1').split('/')); names = (ONLY or ALL)[i_::n_]; done = 0
    for n in names:
        try: draw(n); done += 1
        except Exception as e: print('[icons] FAILED', n, repr(e)[:200], flush=True)
    print('[icons] shard', i_, done, 'of', len(names), flush=True)
