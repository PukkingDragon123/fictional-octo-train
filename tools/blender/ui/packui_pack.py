"""./packui.py's cabinets and ./packreal.py's pack through the organ machine's finish: public/art/pack, and the small pack on the end of the machine itself"""
import os, sys, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from itempass import *
I = os.environ.get('OUT', '/tmp/packui') + '/'; A = os.path.join(HERE, '..', '..', '..', 'public', 'art', ''); os.makedirs(A + 'pack', exist_ok=True)
def draw(t, W, H):
    z = np.load(I + t + '.npz'); r = list(reduce(z['a'], z['n'], z['i'], W, H)); r[0] = punch(r[0], 1.14, 1.26, 0.40)
    r = [np.pad(q, [(1, 1), (1, 1)] + [(0, 0)] * (q.ndim - 2), constant_values=-1 if q is r[2] else 0) for q in r]; return (finish(*r, palettes([(r[0], r[2])])) * 255).round().astype(np.uint8)
for t, W, H in (('tray', 294, 152), ('chest', 294, 236), ('pack', 92, 92)):
    if os.path.exists(I + t + '.npz'): Image.fromarray(draw(t, W, H), 'RGBA').save(A + f'pack/{t}.png', optimize=True)
if os.path.exists(I + 'small.npz') and os.environ.get('MACHINE'):
    a = draw('small', 38, 38); ys, xs = np.nonzero(a[..., 3]); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, wd = a.shape[:2]; f = A + 'bars/organ.png'; im = np.array(Image.open(f).convert('RGBA')); H = im.shape[0] // 6; yy, xx = np.mgrid[0:H, 0:im.shape[1]]; print('small', wd, h)
    for k in range(6):
        q = im[k * H:(k + 1) * H]; q[(xx >= 271) & (yy >= 36) & (yy < 71) & (np.hypot(xx - 270.5, yy - 59) > 6.6)] = 0; y0, x0 = 78 - h, 305 - wd; c = q[y0:y0 + h, x0:x0 + wd]; m = (a[..., 3] > 0) & (np.hypot(xx - 270.5, yy - 59) >= 6.6)[y0:y0 + h, x0:x0 + wd]; c[m] = a[m]
    Image.fromarray(im, 'RGBA').save(f, optimize=True)
# its row of the icon sheets, at every size, in the same finish: SIZE=<s> NAME=i<s>_ YAW=-0.79,-0.4,-0.01,0.38
import json
J = json.load(open(A + 'icons/icons.json')); r = J['names'].index('pack'); NEAR = [1, 2, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0]
for s in J['sizes'] if os.path.exists(I + 'i16_0.npz') else ():
    f = f'{A}icons/i{s}.png'; im = np.array(Image.open(f).convert('RGBA')); w = s + 4; P = [np.pad(draw(f'i{s}_{k}', s, s), [(1, 1), (1, 1), (0, 0)]) for k in range(4)]
    for k in range(J['frames']): im[r * w:(r + 1) * w, k * w:(k + 1) * w] = P[NEAR[k]]
    Image.fromarray(im, 'RGBA').save(f, optimize=True)
