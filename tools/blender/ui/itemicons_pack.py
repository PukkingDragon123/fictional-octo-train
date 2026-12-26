"""the shards of itemicons.py -> public/art/icons: i<size>.png, g<size>.png (the same thing as light, for the hologram and the
tubes), t108.png (the settings cabinet's tabs), icons.json.   OUT=<the shards> python itemicons_pack.py"""
import os, sys, json, glob, numpy as np
from PIL import Image
OUT, A = os.environ['OUT'], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'art', 'icons'); J = json.load(open(os.path.join(A, 'icons.json'))); C = {}
for f in sorted(glob.glob(OUT + '/shard*.npz')): z = np.load(f); C.update({k: z[k] for k in z.files})
NAMES = J['names'] + sorted({k.split('|')[0] for k in C} - set(J['names'])); NAMES = [n for n in NAMES if n + '|32' in C]; NEAR = [1, 2, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0]  # frame 0..15 of the turn -> the step rendered (-1, 0, 1, 2)
def row(n, s): a = C[f'{n}|{s}']; w = s + 4; return np.concatenate([a[:, NEAR[f] * w:(NEAR[f] + 1) * w] for f in range(16)], 1)
def light(a):
    a = a.astype(np.float32) / 255; m = a[..., 3] > 0; near = lambda q: np.roll(q, 1, 0) | np.roll(q, -1, 0) | np.roll(q, 1, 1) | np.roll(q, -1, 1); rim = m & near(~m); body = m & ~rim; c = a[..., :3]; hue = c[body].mean(0) if body.any() else np.ones(3); hue = hue / max(1e-3, hue.max()); L = c.mean(-1, keepdims=True); o = np.zeros_like(a)
    o[..., :3] = np.clip(((L + (c - L) * 1.35) - 0.36) * 1.20 + 0.50, 0.03, 1); o[..., 3] = m; o[rim, :3] = hue * 0.62 + 0.26; r = near(m) & ~m; o[r] = (*(hue * 0.5), 0.35); return (np.clip(o, 0, 1) * 255).astype(np.uint8)
S = sorted({int(k.split('|')[1]) for k in C} - {108}); save = lambda a, f: Image.fromarray(a, 'RGBA').save(os.path.join(A, f), optimize=True)
for s in S: save(np.concatenate([row(n, s) for n in NAMES]), f'i{s}.png')
G = [n for n in J['glow'] if n in NAMES]; [save(np.concatenate([light(row(n, s)) for n in G]), f'g{s}.png') for s in (20, 32, 48)]
B = [n for n in J['big'] if n + '|108' in C]; save(np.concatenate([row(n, 108) for n in B]), 't108.png')
json.dump(dict(frames=16, sizes=S, names=NAMES, glow=G, big=B), open(os.path.join(A, 'icons.json'), 'w')); print(len(NAMES), S, len(G), B)
