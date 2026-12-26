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
import uikit
reset(24); uikit.LIT[0] = True; uikit.LOCAL = False
from iconset import I, ROOT_
SIZES = (20, 32, 48, 72); FRAMES = 16; TEST = os.environ.get('ICO_TEST')
OUT_ = os.path.join(ROOT_, 'public', 'art', 'icons')

only = [x for x in os.environ.get('ONLY', '').split(',') if x]
names = [n for n in I if n != 'tree'] if not only else only
from iconcam import *
from iconcam import cam, sc, tmp, Image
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
