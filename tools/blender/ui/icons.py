"""
THE UI'S ICONS (round 44): every floating icon, notice, quest mark and prompt is one of the small objects in ./iconset.py,
lit from the top left and rendered with Cycles on a turntable at four times its true size, then brought down through a
pixel pass: few colours (one palette per icon, shared by its frames), hard edges, a dark outline, a light rim above.
Writes public/art/icons/i<size>.png (a row per icon, FRAMES across, each cell size + 4) and icons.json (the rows' names).
src/ui/kit/icons.ts draws them. ONLY=heart,map renders just those and puts them in the sheets there are; STILL=1 with
ICO_TEST=<dir> writes one-frame test sheets there instead.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
import uikit, blkit as _bk
reset(24); uikit.LIT[0] = True; uikit.LOCAL = False
from iconset import I, ROOT_
SIZES = (20, 32, 48, 72); FRAMES = 16; TEST = os.environ.get('ICO_TEST')
OUT_ = os.path.join(ROOT_, 'public', 'art', 'icons')

only = [x for x in os.environ.get('ONLY', '').split(',') if x]
names = [n for n in I if n != 'tree'] if not only else only
sc = bpy.context.scene; sc.cycles.samples = 14; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.62, 0.68, 0.72, 1); bg.inputs[1].default_value = 0.75
def lamp_(d, e, c, s): l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.color = c; l.angle = s; o = link(bpy.data.objects.new('l', l)); o.rotation_euler = (-Vector((d[0], -d[2], d[1]))).to_track_quat('-Z', 'Y').to_euler(); return o
lamps = [lamp_((-0.55, 0.75, 0.62), 4.2, (1, 0.93, 0.80), 0.25), lamp_((0.8, 0.1, 0.4), 0.9, (0.62, 0.76, 1), 0.5), lamp_((0.5, 0.7, -0.8), 2.4, (1, 0.85, 0.6), 0.3)]
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); cam.data.type = 'ORTHO'; cam.data.clip_end = 500; sc.camera = cam; EL = 0.16
cam.location = V(0, math.sin(EL) * 160, math.cos(EL) * 160); cam.rotation_euler = (math.pi / 2 - EL, 0, 0)
R_ = 288; sc.render.resolution_x = sc.render.resolution_y = R_
tmp = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'ico_%d.png' % os.getpid()); sc.render.filepath = tmp; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
from PIL import Image
def shoot():
    bpy.ops.render.render(write_still=True); return np.asarray(Image.open(tmp).convert('RGBA'), np.float32) / 255

def down(a, s):
    """area average to s x s (alpha weighted)"""
    yy = np.linspace(0, R_, s + 1); out = np.zeros((s, s, 4), np.float32); P_ = a.copy(); P_[..., :3] *= a[..., 3:]
    I0 = np.zeros((R_ + 1, R_ + 1, 4), np.float64); I0[1:, 1:] = P_.cumsum(0).cumsum(1); g = np.round(yy).astype(int); D = I0[g][:, g]; blk = D[1:, 1:] - D[:-1, 1:] - D[1:, :-1] + D[:-1, :-1]; n = np.outer(np.diff(g), np.diff(g))[..., None]
    al = blk[..., 3:] / n; out[..., :3] = blk[..., :3] / np.maximum(1e-6, blk[..., 3:]); out[..., 3] = al[..., 0]; return out
def pixel(frames, s, colors):
    """frames of one icon at one size: one palette, hard alpha, a sharpened, contrasty picture, outline and rim"""
    F = np.stack([down(f, s) for f in frames]); al = F[..., 3] > 0.46; rgb = F[..., :3]
    L = rgb.mean(-1, keepdims=True); bl_ = np.stack([np.stack([_bk._blur(f[..., c], a, 1) for c in range(3)], -1) for f, a in zip(rgb, al)]); rgb = np.clip(rgb + (rgb - bl_) * 0.75, 0, 1)
    rgb = np.clip((rgb - 0.5) * 1.12 + 0.52, 0, 1); g = rgb.mean(-1, keepdims=True); rgb = np.clip(g + (rgb - g) * 1.22, 0, 1)
    X = rgb[al]; sub = X[np.random.RandomState(3).choice(len(X), min(9000, len(X)), replace=False)] * [0.9, 1.15, 0.8]; C_ = _bk._kmeans(sub, min(colors, len(sub))); lab = np.concatenate([np.argmin((((X[i:i + 20000] * [0.9, 1.15, 0.8])[:, None] - C_[None]) ** 2).sum(-1), 1) for i in range(0, len(X), 20000)]); q = np.zeros_like(rgb); q[al] = (C_ / [0.9, 1.15, 0.8])[lab]
    c = s + 4; out = np.zeros((len(frames), c, c, 4), np.float32); out[:, 2:-2, 2:-2, :3] = q; out[:, 2:-2, 2:-2, 3] = al
    A = out[..., 3] > 0.5; up = np.roll(A, 1, 1); lf = np.roll(A, 1, 2); dn = np.roll(A, -1, 1); rt = np.roll(A, -1, 2)
    rim = A & ~(up & lf); shd = A & ~(dn & rt) & ~rim
    if s >= 32: out[rim, :3] = np.clip(out[rim, :3] * 1.18 + 0.10, 0, 1); out[shd, :3] *= 0.74
    ol = ~A & (up | lf | dn | rt); out[ol] = (0.07, 0.05, 0.03, 1); return out
import time as _t
sheets = {s: [] for s in SIZES}; t0 = _t.time()
for n in names:
    keep = set(bpy.data.objects)
    try: obs = [o for o in I[n]() if o is not None]
    except Exception as e: print('[icons] FAILED', n, repr(e), flush=True); raise
    ob = join(obs, n) if len(obs) > 1 else obs[0]; g = get_co(ob); lo, hi = g.min(0), g.max(0); c = (lo + hi) / 2; rad = max(np.hypot(g[:, 0] - c[0], (g[:, 2] - c[2])).max() * 0.94, (hi[1] - lo[1]) / 2 * 1.02, (hi[0] - lo[0]) / 2 * 1.04)
    if not np.isfinite(g).all(): raise RuntimeError('[icons] %s has NaN' % n)
    set_co(ob, g - c); cam.data.ortho_scale = rad * 2.06; e0 = ob.rotation_euler.copy()
    fr = []
    for f in range(FRAMES if not os.environ.get('STILL') else 1): ob.rotation_euler = (0, 0, f / FRAMES * 2 * math.pi); fr.append(shoot())
    for s in SIZES: sheets[s].append(pixel(fr, s, {20: 14, 32: 18, 48: 22, 72: 28}[s]))
    for o in [o for o in bpy.data.objects if o not in keep]: bpy.data.objects.remove(o, do_unlink=True)
    print('[icons] %s %.0fs' % (n, _t.time() - t0), flush=True)
if os.path.exists(tmp): os.remove(tmp)
out_ = TEST or OUT_; rows = {s: [np.concatenate(list(fr), 1) for fr in sheets[s]] for s in SIZES}
if only and not TEST:
    old = json.load(open(os.path.join(out_, 'icons.json'))); at = {n: i for i, n in enumerate(names)}; all_ = old['names'] + [n for n in names if n not in old['names']]
    for s in SIZES:
        im = np.asarray(Image.open(os.path.join(out_, 'i%d.png' % s)).convert('RGBA'), np.float32) / 255; c = s + 4
        rows[s] = [rows[s][at[n]] if n in at else im[i * c:(i + 1) * c] for i, n in enumerate(all_)]
    names = all_
os.makedirs(out_, exist_ok=True)
for s in SIZES:
    im = np.concatenate(rows[s], 0); Image.fromarray((im * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(out_, 'i%d.png' % s), optimize=True)
with open(os.path.join(out_, 'icons.json'), 'w') as f: json.dump({'names': names, 'frames': FRAMES, 'sizes': SIZES}, f)
