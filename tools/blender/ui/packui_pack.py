"""./packui.py's cabinets and ./packreal.py's pack drawn as pixel art, flat tones and one dark line like every icon (./stylepass.py): public/art/pack, the pack's
row of the icon sheets, and with MACHINE=1 the small one on the end of the organ machine (on a freshly packed organ.png)"""
import json, os, sys, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import stylepass as Z
I = os.environ.get('OUT', '/tmp/packui') + '/'; A = os.path.join(HERE, '..', '..', '..', 'public', 'art', ''); os.makedirs(A + 'pack', exist_ok=True); u8 = lambda a: (a * 255).round().astype(np.uint8)
def raw(n): z = np.load(I + n + '.npz'); a = np.stack([z['a'], z['n'], z['i']]); R = max(a.shape[1:3]); o = np.zeros((3, R, R, 4), np.uint8); o[:, :a.shape[1], :a.shape[2]] = a; return o
def prep(names, mats, label=False):
    """as stylepass.prep, but what is rare and plain to see (brass, a white label) counts for more, so it keeps a paint of its own"""
    P, _, _ = Z.prep(np.stack([raw(n) for n in names]), False, mats); X = np.concatenate([p[0][p[1]] for p in P]); l = X.mean(1); w = X[l > 0.72] if label else X[np.ptp(X, axis=1) > 0.22]; k = int(len(X) * (0.03 if label else 0.12) / max(1, len(w))); X = np.concatenate([X] + [w] * k) if len(w) else X; C, M = Z.cluster(X, mats); return P, C, [Z.ramp(m) for m in M]
def worn(a, seed):
    """paint chipped off the top and bottom rims: short bright runs with a dark lip (only there: the rows between repeat)"""
    r = np.random.RandomState(seed); h, w = a.shape[:2]
    for y0 in (3, 3, 3, 4, 4, h - 6, h - 6, h - 5, h - 5):
        x, n = r.randint(14, w - 24), r.randint(2, 7); a[y0, x:x + n, :3] = (176, 180, 172); a[y0 + 1, x + 1:x + n, :3] = (92, 62, 40) if r.rand() < 0.5 else (52, 54, 56)
    return a
for t, W, H in (('tray', 294, 152), ('chest', 294, 236)):
    if os.path.exists(I + t + '.npz'): Image.fromarray(worn(u8(Z.style(prep([t], 9), W))[1:H + 3, 1:W + 3], W + H), 'RGBA').save(A + f'pack/{t}.png', optimize=True)
if os.path.exists(I + 'pack0.npz'):
    pre = prep([f'pack{k}' for k in range(4)], 9, True); cell = lambda s, k: u8(Z.style(pre, s))[:, k * (s + 4):(k + 1) * (s + 4)]; Image.fromarray(cell(92, 1)[1:-1, 1:-1], 'RGBA').save(A + 'pack/pack.png', optimize=True)
    J = json.load(open(A + 'icons/icons.json')); r = J['names'].index('pack'); NEAR = [1, 2, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0]
    for s in J['sizes']:
        f = f'{A}icons/i{s}.png'; im = np.array(Image.open(f).convert('RGBA')); w = s + 4; a = u8(Z.style(pre, s))
        for k in range(J['frames']): im[r * w:(r + 1) * w, k * w:(k + 1) * w] = a[:, NEAR[k] * w:(NEAR[k] + 1) * w]
        Image.fromarray(im, 'RGBA').save(f, optimize=True)
    if os.environ.get('MACHINE'):
        a = cell(38, 1); ys, xs = np.nonzero(a[..., 3]); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, wd = a.shape[:2]; f = A + 'bars/organ.png'; im = np.array(Image.open(f).convert('RGBA')); H = im.shape[0] // 6; yy, xx = np.mgrid[0:H, 0:im.shape[1]]; dial = np.hypot(xx - 270.5, yy - 59) < 6.6
        for k in range(6):
            q = im[k * H:(k + 1) * H]; q[(xx >= 271) & (yy >= 36) & (yy < 71) & ~dial] = 0; y0, x0 = 78 - h, 305 - wd; c = q[y0:y0 + h, x0:x0 + wd]; m = (a[..., 3] > 0) & ~dial[y0:y0 + h, x0:x0 + wd]; c[m] = a[m]
        Image.fromarray(im, 'RGBA').save(f, optimize=True)
