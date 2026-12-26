"""the organ machine's pictures through the item icons' finish, one under the other (dry, full, four steps of moving), and where everything is in them (public/art/bars)"""
import json, os, math, sys, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from itempass import *
I = os.environ.get('OUT', '/tmp/organ') + '/'; O = os.path.join(HERE, '..', '..', '..', 'public', 'art', 'bars', ''); os.makedirs(O, exist_ok=True); J = json.load(open(I + 'organ.json')); W, H = J['w'], J['h']; E = math.tan(0.30); R = []
for t in ('empty', 'full', 'move0', 'move1', 'move2', 'move3'):
    z = np.load(I + t + '.npz'); r = list(reduce(z['a'], z['n'], z['i'], W, H)); r[0] = punch(r[0], 1.14, 1.26, 0.40); r = [np.pad(q, [(1, 1), (1, 1)] + [(0, 0)] * (q.ndim - 2), constant_values=-1 if q is r[2] else 0) for q in r]; R.append(r)
P = palettes([(r[0], r[2]) for r in R]); S = np.concatenate([finish(*r, P) for r in R]); Image.fromarray((S * 255).round().astype(np.uint8), 'RGBA').save(O + 'organ.png', optimize=True)
w, h = W + 2, H + 2; X = lambda x: round(x) + 1; Y = lambda y, z=0: round(H - y + z * E) + 1            # from the page (y up) to the picture (y down); what stands forward lies lower
box = lambda x0, y0, x1, y1, z=0: [X(x0), Y(y1, z), X(x1) - X(x0), Y(y0, z) - Y(y1, z)]
bars = {'hp': box(J['hp'][0], J['hp'][2] - 5, J['hp'][1], J['hp'][2] + 5), 'st': box(J['st'][0], J['st'][2] - 5, J['st'][1], J['st'][2] + 5)}
for k, (a, b) in zip(('mind', 'food', 'water'), J['sm']): bars[k] = box(a, J['sy'] - 5, b, J['sy'] + 5)
al = np.where(S[:h, :, 3].any(1))[0]; ac = np.where(S[:h, :, 3].any(0))[0]; c = J['col']; dy = J['dy']
out = dict(w=w, h=h, box=[int(ac[0]), int(al[0]), int(ac[-1] - ac[0] + 1), int(al[-1] - al[0] + 1)], bars=bars, plate={k: box(a, 34.4, b, 48.6) for k, (a, b) in c.items()},
           glass={k: box(x - r, a, x + r, b, z + r) for k, (x, a, b, r, z) in J['glass'].items()}, dial=[[X(x), Y(y, z), round(r, 1)] for x, y, z, r in J['dial']],
           sock=[box(x - J['sr'] + 1.4, y - J['sr'] + 1.4, x + J['sr'] - 1.4, y + J['sr'] - 1.4, -2) for x, y in J['sock']], valve=[box(J['brain'][0] - 12 + k * 9, 104, J['brain'][0] - 6 + k * 9, 114.5, 1) for k in range(3)],
           organ={'mind': [0, 0, X(57), Y(dy + 1)], 'hp': [X(57), 0, X(121) - X(57), Y(dy + 1)], 'st': [X(121), 0, X(173.5) - X(121), Y(dy + 1)], 'food': [X(173.5), 0, X(226) - X(173.5), Y(dy + 1)], 'water': [X(226), 0, X(273) - X(226), Y(dy + 1)], 'pack': [X(273), Y(96), w - X(273), Y(dy + 1) - Y(96)]})
json.dump(out, open(O + 'organ.json', 'w'), separators=(',', ':')); print(w, h, out['box'], os.path.getsize(O + 'organ.png'))
