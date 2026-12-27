"""./packui.py's cabinets and ./packreal.py's pack drawn as pixel art (./stylepass.py) and painted with worn metal and canvas (./texpass.py): public/art/pack, the pack's
row of the icon sheets, and with MACHINE=1 the small one on the end of the organ machine (on a freshly packed organ.png)"""
import json, os, sys, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import stylepass as Z, texpass as X
I = os.environ.get('OUT', '/tmp/packui') + '/'; A = os.path.join(HERE, '..', '..', '..', 'public', 'art', ''); os.makedirs(A + 'pack', exist_ok=True); u8 = lambda a: (a * 255).round().astype(np.uint8)
def raw(n): z = np.load(I + n + '.npz'); a = np.stack([z['a'], z['n'], z['i']]); R = max(a.shape[1:3]); o = np.zeros((3, R, R, 4), np.uint8); o[:, :a.shape[1], :a.shape[2]] = a; return o
def prep(names, mats):
    """as stylepass.prep, but the little brass there is counts for more, so it keeps a paint of its own"""
    P, _, _ = Z.prep(np.stack([raw(n) for n in names]), False, mats); Q = np.concatenate([p[0][p[1]] for p in P]); w = Q[np.ptp(Q, axis=1) > 0.22]; k = int(len(Q) * 0.12 / max(1, len(w))); Q = np.concatenate([Q] + [w] * k) if len(w) else Q; C, M = Z.cluster(Q, mats); return P, C, [Z.ramp(m) for m in M]
def rows(a, head, n):
    """the flat cabinet with n rows of sockets in place of its two, so that no two rows wear alike"""
    return np.concatenate([a[:head]] + [a[head + (54 if k == n - 1 else 0):][:54] for k in range(n)] + [a[head + 108:]])
for t, W, H, head, n, kinds in (('tray', 294, 152, 33, 4, 3), ('chest', 294, 236, 93, 5, 1)):      # (src/ui/pack/packWindow.ts cuts them: three trays side by side)
    if os.path.exists(I + t + '.npz'):
        a = rows(Z.style(prep([t], 9), W)[1:H + 3, 1:W + 3], head, n); b = [(head + 54 * q, min(max(13 + 54 * k, 8), W - 6)) for q in range(n + 1) for k in range(6)]
        Image.fromarray(u8(np.concatenate([X.paint(a, 3 + 4 * v + len(t), b) for v in range(kinds)], 1)), 'RGBA').save(A + f'pack/{t}.png', optimize=True)
if os.path.exists(I + 'pack0.npz'):
    PK = [raw(f'pack{k}') for k in range(4)]; cell = lambda s, k: u8(X.soft(PK[k], s)); Image.fromarray(cell(92, 1)[1:-1, 1:-1], 'RGBA').save(A + 'pack/pack.png', optimize=True)
    J = json.load(open(A + 'icons/icons.json')); r = J['names'].index('pack'); NEAR = [1, 2, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0]
    for s in J['sizes']:
        f = f'{A}icons/i{s}.png'; im = np.array(Image.open(f).convert('RGBA')); w = s + 4; a = np.concatenate([cell(s, k) for k in range(4)], 1)
        for k in range(J['frames']): im[r * w:(r + 1) * w, k * w:(k + 1) * w] = a[:, NEAR[k] * w:(NEAR[k] + 1) * w]
        Image.fromarray(im, 'RGBA').save(f, optimize=True)
    if os.environ.get('MACHINE'):
        a = cell(38, 1); ys, xs = np.nonzero(a[..., 3]); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, wd = a.shape[:2]; f = A + 'bars/organ.png'; im = np.array(Image.open(f).convert('RGBA')); H = im.shape[0] // 6; yy, xx = np.mgrid[0:H, 0:im.shape[1]]; dial = np.hypot(xx - 270.5, yy - 59) < 6.6
        for k in range(6):
            q = im[k * H:(k + 1) * H]; q[(xx >= 271) & (yy >= 36) & (yy < 71) & ~dial] = 0; y0, x0 = 78 - h, 305 - wd; c = q[y0:y0 + h, x0:x0 + wd]; m = (a[..., 3] > 0) & ~dial[y0:y0 + h, x0:x0 + wd]; c[m] = a[m]
        Image.fromarray(im, 'RGBA').save(f, optimize=True)
