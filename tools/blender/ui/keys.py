"""
THE PROMPTS' KEY CAPS (round 44): a bone key seen from above and in front, up and pressed, in the widths of U, at two true
sizes, through the icons' pixel pass (./iconcam.py). Writes public/art/icons/k<size>.png (a row per width: up, down) and
keys.json (each row's width and where the legend sits). src/ui/kit/keycap.ts prints the letter on it.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
import uikit
reset(24); uikit.LIT[0] = True; uikit.LOCAL = False
from iconcam import *
from iconcam import cam, sc, tmp, Image
OUT_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'art', 'icons')
U = (1, 1.6, 2.3, 3.2); SIZES = (24, 36); EL_ = 0.80
CAPM = mat('kcap', 0xcdb98a, 0xf6ecc8, chips=0.35, chip_w=1.4, blotch=0.16, scratch=0.10, grime=0.35, ao=4, grain=0.02); BASEM = mat('kbase', 0x2a2b26, 0x6a6c60, chips=0.4, chip_w=1.0, blotch=0.1, scratch=0.1, grime=0.4, ao=4, grain=0.02); GOLD = mat('kgold', 0xb87a18, 0xf0cc70, chips=0.3, chip_w=1.0, blotch=0.1, scratch=0.1, grime=0.3, ao=3, grain=0.02)
def cap(u, dn):
    """x right, y up, z toward the eyes; the cap's own height is y"""
    w = 40 * u; h = 40; y0 = -12 if dn else 0; up = RX(-math.pi / 2); hi = 15
    a = slab('base', chamfer(w + 5, h + 5, 5), -15, -9, BASEM, 1.2, at=up); g = slab('ring', chamfer(w + 2, h + 2, 4), -9.4, -7.6, GOLD, 0.6, at=up)
    o = slab('cap', chamfer(w, h, 4), -7, hi, CAPM, 2.4, segs=3, at=up); co = get_co(o); k = np.clip((co[:, 1] + 7) / (hi + 7), 0, 1); co[:, 0] -= np.sign(co[:, 0]) * k * 4.6 * (np.abs(co[:, 0]) > 1); co[:, 2] = co[:, 2] * (1 - k * 0.2) - k * 1.0; co[:, 1] += y0; set_co(o, co)
    return [a, g, o]
rows = {s: [] for s in SIZES}; meta = {'sizes': list(SIZES), 'w': {s: [] for s in SIZES}, 'u': list(U)}
for u in U:
    fr = []
    for dn in (0, 1):
        keep = set(bpy.data.objects); o = join(cap(u, dn), 'k'); sc.render.resolution_x = int(round(R_ * u)); sc.render.resolution_y = R_; cam.data.ortho_scale = 51 * max(u, 1); cam.data.sensor_fit = 'HORIZONTAL' if u >= 1 else 'VERTICAL'
        a = shoot(EL_); a[..., :3] = np.clip(a[..., :3] * 0.95, 0, 1); fr.append(a)
        for q in [q for q in bpy.data.objects if q not in keep]: bpy.data.objects.remove(q, do_unlink=True)
    for s in SIZES:
        w = int(round(s * u)); F = []
        for f in fr:
            im = Image.fromarray((f * 255).astype(np.uint8), 'RGBA'); P_ = np.asarray(im, np.float32) / 255; P_ = P_.copy(); P_[..., :3] *= P_[..., 3:]; q = np.asarray(Image.fromarray((P_ * 255).astype(np.uint8), 'RGBA').resize((w, s), Image.BOX), np.float32) / 255; q = q.copy(); q[..., :3] /= np.maximum(1e-4, q[..., 3:]); F.append(np.clip(q, 0, 1))
        rows[s].append(pixel_at(F, 16)); meta['w'][s].append(w + 4)
for s in SIZES:
    c = s + 4; W = max(r.shape[2] for r in rows[s]); sheet = np.zeros((c * 2 * len(U), W, 4), np.float32)
    for i, r in enumerate(rows[s]):
        for d in (0, 1): sheet[(i * 2 + d) * c:(i * 2 + d + 1) * c, :r.shape[2]] = r[d]
    Image.fromarray((sheet * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(OUT_, 'k%d.png' % s), optimize=True)
with open(os.path.join(OUT_, 'keys.json'), 'w') as f: json.dump(meta, f)
if os.path.exists(tmp): os.remove(tmp)
print('[keys] done')
