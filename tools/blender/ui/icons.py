"""
THE UI'S ICONS (rounds 44, 45): every floating icon, button picture, notice, quest mark and prompt is one of the small
objects in ./iconset.py, made and lit like the crafted items (docs/style/ui-style.png): real worn materials, seen a little
from above and from the side, dark lines between its parts, a black outline, a dithered shadow at its foot. Rendered on a
turntable at four times its largest size and brought down to four true sizes through the pixel pass of ./platekit.py.
Writes public/art/icons/i<size>.png (a row per icon, FRAMES across, each cell size + 4) and icons.json (the rows' names), and
for the marks a tube shows (CRT) g<size>.png: the same object as light, no ink, a bright rim and a fringe of its own colour.
Only the four frames of the sway (iconTurn: -1, 0, 1, 2) are rendered; the rest of a row repeats the nearest of them.
src/ui/kit/icons.ts draws them. ONLY=heart,map renders just those and puts them in the sheets there are; STILL=1 with
ICO_TEST=<dir> writes one-frame test sheets there instead.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
import time as _t
reset(24)
import platekit as pk
from PIL import Image
from iconset import I, ROOT_
from iconset3 import REAL
BIG = bool(os.environ.get('BIG')); TABS = ['speaker', 'crt', 'camera', 'switches', 'reel', 'skull', 'keycap', 'moon']
SIZES = (108,) if BIG else (20, 32, 48, 72); FRAMES = 16; TEST = os.environ.get('ICO_TEST'); COL = {20: 20, 32: 28, 48: 36, 72: 44, 108: 60}; R_ = 432 if BIG else 288; ELV, YAW = 0.42, -0.42
CRT = 'heart brain food water sleep claw razor dagger bruise teeth fire fracture shard bullet saw blood germ splint stitch bandage thermo bolt gauge wilt sun cold cloud ale crystal weight lungs pills pot siren walkie hourglass map clipboard letter coins coin flask lattice gear'.split(); CSZ = (20, 32, 48); SWAY = (0, 1, 2, 15); NEAR = [0, 1, 2, 2, 2, 2, 2, 2, 15, 15, 15, 15, 15, 15, 15, 15]
OUT_ = os.path.join(ROOT_, 'public', 'art', 'icons'); FLAT = {'back', 'play', 'coin', 'credit', 'map', 'letter', 'clipboard', 'bolt'}
only = [x for x in os.environ.get('ONLY', '').split(',') if x]; names = only or ([n for n in TABS if n in I] if BIG else [n for n in I if n != 'tree'])
pk.studio(int(os.environ.get('SPP', '6')), key=3.9, fill=0.6); sc = bpy.context.scene; cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.clip_end = 2000; cam.data.clip_start = 1
cam.location = V(0, math.sin(ELV) * 1160, math.cos(ELV) * 1160); cam.rotation_euler = (math.pi / 2 - ELV, 0, 0); sc.render.resolution_x = sc.render.resolution_y = R_; sc.render.resolution_percentage = 100

def down(a, s):
    """area average to s x s (alpha weighted)"""
    P = a.copy(); P[..., :3] *= a[..., 3:]; A = np.zeros((R_ + 1, R_ + 1, 4), np.float64); A[1:, 1:] = P.cumsum(0).cumsum(1); g = np.round(np.linspace(0, R_, s + 1)).astype(int); D = A[g][:, g]; b = D[1:, 1:] - D[:-1, 1:] - D[1:, :-1] + D[:-1, :-1]; n = np.diff(g)[:, None, None] * np.diff(g)[None, :, None]
    out = np.zeros((s, s, 4), np.float32); out[..., :3] = b[..., :3] / np.maximum(1e-6, b[..., 3:]); out[..., 3] = (b[..., 3:] / n)[..., 0]; return out
def cells(F, D, s, real=False):
    """the frames of one icon at one size: one palette, a dark outline, a shadow in every other pixel at the lower right"""
    k = {20: 0.35, 32: 0.75, 48: 1.0, 72: 1.0, 108: 1.0}[s]; Q = []
    for a, d in zip(F, D): b = down(a, s); m = b[..., 3] > 0.42; r = pk.tone(b, m, sharp=0.7 if s < 40 else 0.45, contrast=1.12, sat=1.06, lift=0.02) if real else pk.tone(b, m, sharp=0.95 if s < 40 else 0.8, contrast=1.18, sat=1.24, lift=0.03); Q.append((r * (1 - (1 - pk.lines(d)) * k), m))
    P = pk.palette(np.concatenate([r[m] for r, m in Q]), COL[s]); out = np.zeros((s + 4, (s + 4) * len(Q), 4), np.float32); yy, xx = np.mgrid[0:s + 4, 0:s + 4]
    for i, (r, m) in enumerate(Q):
        o = np.zeros((s + 4, s + 4, 4), np.float32); M_ = np.zeros((s + 4, s + 4), bool); M_[2:-2, 2:-2] = m; o[2:-2, 2:-2, :3] = pk.snap(r, m, P, 0.0 if real else 0.03); o[M_, 3] = 1; ol = ~M_ & (np.roll(M_, 1, 0) | np.roll(M_, -1, 0) | np.roll(M_, 1, 1) | np.roll(M_, -1, 1)); o[ol] = (*pk.OUTL, 1)
        T_ = M_ | ol; S = (np.roll(T_, (1, 1), (0, 1)) | np.roll(T_, 1, 0)) & ~T_; S[0] = S[:, 0] = False; o[S & ((xx + yy) % 2 == 0)] = (*pk.OUTL, 0.8); out[:, i * (s + 4):(i + 1) * (s + 4)] = o
    return out
def light(F, D, s):
    """the same frames as a tube shows them: full of its own light, the rim brightest, two rings of glow round it"""
    out = np.zeros((s + 4, (s + 4) * len(F), 4), np.float32); near = lambda M_: np.roll(M_, 1, 0) | np.roll(M_, -1, 0) | np.roll(M_, 1, 1) | np.roll(M_, -1, 1)
    for i, (a, d) in enumerate(zip(F, D)):
        b = down(a, s); m = b[..., 3] > 0.42; r = pk.tone(b, m, sharp=1.0, contrast=1.22, sat=1.5, lift=0.07) * (1 - (1 - pk.lines(d)) * 0.8); hue = r[m].mean(0); hue = hue / max(1e-3, hue.max()); M_ = np.zeros((s + 4, s + 4), bool); M_[2:-2, 2:-2] = m; c = np.zeros((s + 4, s + 4, 4), np.float32); c[2:-2, 2:-2, :3] = np.clip(r * 0.9 + 0.10 * hue, 0, 1)
        rim = M_ & near(~M_); c[rim, :3] = c[rim, :3] * 0.62 + 0.38 * (hue * 0.8 + 0.2); c[M_, 3] = 1; r1 = near(M_) & ~M_; r2 = near(M_ | r1) & ~M_ & ~r1; c[r1] = (*(hue * 0.30), 0.85); c[r2] = (*(hue * 0.5), 0.28); out[:, i * (s + 4):(i + 1) * (s + 4)] = c
    return out
rows = {s: [] for s in SIZES}; glow = {s: {} for s in CSZ}; t0 = _t.time()
for n in names:
    keep = set(bpy.data.objects); obs = [o for o in I[n]() if o is not None]; bpy.context.view_layer.update(); g = np.concatenate([get_co(o) for o in obs])
    if not np.isfinite(g).all(): raise RuntimeError('[icons] %s has NaN' % n)
    lo, hi = g.min(0), g.max(0); c = (lo + hi) / 2; y0 = YAW * (0.35 if n in FLAT else 1.0); e = ELV; rad = 0.0; piv = link(bpy.data.objects.new('piv', None))
    for o in obs: set_co(o, get_co(o) - c); o.parent = piv; o.pass_index = pk.nid()
    g = g - c; a = y0; x = g[:, 0] * math.cos(a) + g[:, 2] * math.sin(a); z = -g[:, 0] * math.sin(a) + g[:, 2] * math.cos(a); y = g[:, 1] * math.cos(e) - z * math.sin(e); wide = max(np.hypot(g[:, 0], g[:, 2]).max() * 0.92, (x.max() - x.min()) / 2, (y.max() - y.min()) / 2); mx, my = (x.max() + x.min()) / 2, (y.max() + y.min()) / 2
    wide = max((x.max() - x.min()) / 2, (y.max() - y.min()) / 2, wide * 0.86); cam.data.ortho_scale = wide * 2.04; cam.location = V(0, math.sin(e) * 1160 + my * math.cos(e), math.cos(e) * 1160 - my * math.sin(e)); F = []; D = {s: [] for s in SIZES}
    still = bool(os.environ.get('STILL'))
    for f in (0,) if still else SWAY:
        piv.rotation_euler = (0, 0, y0 + f / FRAMES * 2 * math.pi); bpy.context.view_layer.update(); F.append(pk._render())
        for s in SIZES: D[s].append(pk.ids(s, s))
    spread = lambda A_, s: A_ if still else np.concatenate([A_[:, SWAY.index(NEAR[f]) * (s + 4):(SWAY.index(NEAR[f]) + 1) * (s + 4)] for f in range(FRAMES)], 1)
    for s in SIZES: rows[s].append(spread(cells(F, D[s], s, n in REAL), s))
    if n in CRT and not BIG:
        for s in CSZ: glow[s][n] = spread(light(F, D[s], s), s)
    for o in [o for o in bpy.data.objects if o not in keep]: bpy.data.objects.remove(o, do_unlink=True)
    print('[icons] %s %.0fs' % (n, _t.time() - t0), flush=True)
out_ = TEST or OUT_; gn = [n for n in names if n in CRT]
if BIG:  # the pictures of a page's own keys, for a screen of three pixels to one: t108.png, `big` in icons.json
    f_ = os.path.join(out_, 'icons.json'); js = json.load(open(f_)) if os.path.exists(f_) else {}; o_ = js.get('big', []) if only else []; im = np.asarray(Image.open(os.path.join(out_, 't108.png')).convert('RGBA'), np.float32) / 255 if o_ else None; all_ = o_ + [n for n in names if n not in o_]
    im = np.concatenate([rows[108][names.index(n)] if n in names else im[i * 112:(i + 1) * 112] for i, n in enumerate(all_)], 0); Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(out_, 't108.png'), optimize=True); js['big'] = all_
    with open(f_, 'w') as f: json.dump(js, f)
    sys.exit(0)
if only and not TEST:
    old = json.load(open(os.path.join(out_, 'icons.json'))); at = {n: i for i, n in enumerate(names)}; all_ = old['names'] + [n for n in names if n not in old['names']]
    for s in SIZES: im = np.asarray(Image.open(os.path.join(out_, 'i%d.png' % s)).convert('RGBA'), np.float32) / 255; c = s + 4; rows[s] = [rows[s][at[n]] if n in at else im[i * c:(i + 1) * c] for i, n in enumerate(all_)]
    og = old.get('glow', []); ga = og + [n for n in gn if n not in og]
    for s in CSZ:
        c = s + 4; f_ = os.path.join(out_, 'g%d.png' % s); im = np.asarray(Image.open(f_).convert('RGBA'), np.float32) / 255 if og else None
        for i, n in enumerate(og): glow[s].setdefault(n, im[i * c:(i + 1) * c])
    names = all_; gn = ga
os.makedirs(out_, exist_ok=True); j_ = os.path.join(out_, 'icons.json'); big_ = json.load(open(j_)).get('big', []) if os.path.exists(j_) else []
for s in SIZES: im = np.concatenate(rows[s], 0); Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(out_, 'i%d.png' % s), optimize=True)
if gn:
    for s in CSZ: Image.fromarray((np.clip(np.concatenate([glow[s][n] for n in gn], 0), 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(out_, 'g%d.png' % s), optimize=True)
with open(os.path.join(out_, 'icons.json'), 'w') as f: json.dump({'names': names, 'frames': FRAMES, 'sizes': SIZES, 'glow': gn, 'big': big_}, f)
