"""
THE DRAWN FINISH of the UI's icons: a rendered model turned into pixel art the way a hand would draw it, not a shrunk photograph.
A thing is sorted into a few materials (its colour with the light taken out); each has a ramp of five flat tones, cool and deep in
the shade, warm in the light; the tone comes from the shape's own turning, not from the texture's grain; a pixel is whatever
fills most of it; lone specks are taken out; the lit edge is a tone up, the far edge a tone down; one firm dark line round it all.
  style(frames, s) -> a strip of len(frames) cells, each (s + 4) square, rgba 0..1     frames: (F, 3, R, R, 4) uint8: colour, normals, index
"""
import colorsys, numpy as np
LW = np.array([0.3, 0.59, 0.11]); LIGHT = np.array([-0.50, 0.66, 0.56]); LIGHT = LIGHT / np.linalg.norm(LIGHT); INK = np.array([0x0b, 0x0a, 0x10]) / 255
lum = lambda c: (c * LW).sum(-1)

def unpack(f):
    a, n, i = (f[k].astype(np.float32) for k in range(3)); on = a[..., 3] > 128; nr = n[..., :3] / 127.5 - 1; nr /= np.maximum(1e-6, np.linalg.norm(nr, axis=-1, keepdims=True))
    if nr[on][:, 2].mean() < 0: nr = nr * np.array([1, 1, -1])  # (Blender's camera looks along +z)
    part = (np.round((i[..., 0] - 1) / 4) + 64 * np.round((i[..., 1] - 1) / 4)).astype(int); part[~on] = -1; return a[..., :3] / 255, on, nr, part, i[..., 2]

def calm(c, on, part, r=2, it=3, k=0.10):
    """the paint without its grain: a mean of the near pixels of the same part and nearly the same colour, a few times over"""
    for _ in range(it):
        s = np.zeros_like(c); w = np.zeros(c.shape[:2]); 
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                q = np.roll(c, (dy * 2, dx * 2), (0, 1)); g = (np.roll(part, (dy * 2, dx * 2), (0, 1)) == part) & on; ww = g * np.exp(-((q - c) ** 2).sum(-1) / (2 * k * k)); s += q * ww[..., None]; w += ww
        c = np.where(on[..., None], s / np.maximum(1e-6, w)[..., None], c)
    return c

def feat(c):
    l = lum(c)[..., None]; return np.concatenate([l * 1.25, (c - l) * 2.1], -1)
def cluster(X, k, seed=3):
    """colours far apart first, so a small bright thing keeps a colour of its own"""
    X = X[np.random.RandomState(seed).permutation(len(X))[:6000]]; F = feat(X); C = [F[np.argmin(((F - np.median(F, 0)) ** 2).sum(1))]]; d = ((F - C[0]) ** 2).sum(1)
    while len(C) < k:
        j = np.argsort(d)[int(len(d) * 0.992)]
        if d[j] < 0.030: break
        C.append(F[j]); d = np.minimum(d, ((F - F[j]) ** 2).sum(1))
    C = np.array(C)
    for _ in range(12):
        g = ((F[:, None] - C[None]) ** 2).sum(-1).argmin(1)
        for j in range(len(C)):
            if (g == j).any(): C[j] = F[g == j].mean(0)
    return C, np.array([np.median(X[g == j], 0) if (g == j).any() else X.mean(0) for j in range(len(C))])

_M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]]); _M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]])
def lab_(c): c = np.asarray(c, float); c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4); return np.cbrt(c @ _M1.T) @ _M2.T
def rgb_(q): c = (np.asarray(q, float) @ np.linalg.inv(_M2).T) ** 3 @ np.linalg.inv(_M1).T; c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def _over(q): c = (q @ np.linalg.inv(_M2).T) ** 3 @ np.linalg.inv(_M1).T; return c.max() > 1.02 or c.min() < -0.012
def ramp(c):
    """five tones of one material, the hue walking to violet blue in the shade and to amber in the light; even steps to the eye"""
    L, a, b = lab_(np.clip(c, 0, 1)); L = float(np.clip(0.555 + (L - 0.55) * 1.16, 0.20, 0.91)); C = float(np.hypot(a, b)); C = C * 1.08 if C > 0.035 else C * 0.9; h = float(np.arctan2(b, a)); out = []
    for f, sw, k, dl in ((0, 0.42, 0.80, -0.30), (1, 0.22, 0.95, -0.155), (2, 0, 1.0, 0.0), (3, 0.16, 0.95, 0.085), (4, 0.30, 0.72, 0.17)):
        goal = -1.45 if f < 2 else 1.55; d = (goal - h + np.pi) % (2 * np.pi) - np.pi; H = h + np.sign(d) * min(abs(d), sw * (0.45 if C > 0.12 else 1)); l = np.clip(L + dl * (0.62 + 0.55 * L if f < 2 else 1 if L < 0.8 else 0.6), 0.10, 0.985); cc = C * k
        q = np.array([l, np.cos(H) * cc, np.sin(H) * cc]); q[1:] += np.array([-0.002, -0.020]) * (f < 2) * (2 - f) * 0.6 + np.array([0.002, 0.012]) * (f > 2) * (f - 2) * 0.6; 
        while cc > 0.005 and _over(q): q[1:] *= 0.95; cc *= 0.95
        out.append(rgb_(q))
    return np.array(out)

def vote(lab, on, s, n):
    """(R, R) labels 0..n-1 -> (s, s) the label with the most samples, and how full the pixel is"""
    R = lab.shape[0]; y = (np.arange(R) * s // R); q = np.zeros((s, s, n), np.float32); yy, xx = np.meshgrid(y, y, indexing='ij'); np.add.at(q, (yy[on], xx[on], lab[on]), 1); t = np.zeros((s, s)); np.add.at(t, (yy, xx), 1); return q, q.sum(-1) / t
def mean(v, on, s):
    R = v.shape[0]; y = (np.arange(R) * s // R); yy, xx = np.meshgrid(y, y, indexing='ij'); q = np.zeros((s, s) + v.shape[2:]); w = np.zeros((s, s)); np.add.at(q, (yy[on], xx[on]), v[on]); np.add.at(w, (yy[on], xx[on]), 1); return q / np.maximum(1, w).reshape(w.shape + (1,) * (v.ndim - 2))
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1)); N8 = N4 + ((1, 1), (1, -1), (-1, 1), (-1, -1))
sh = lambda m, d, fill: np.pad(m, 1, constant_values=fill)[1 + d[0]:1 + d[0] + m.shape[0], 1 + d[1]:1 + d[1] + m.shape[1]]

def despeck(key, solid, near=N4, it=2, only=None):
    """a pixel no neighbour agrees with takes what most of them are"""
    for _ in range(it):
        nb = np.stack([sh(key, d, -1) for d in N8]); same = np.stack([sh(key, d, -1) == key for d in near]).any(0); bad = solid & ~same
        if only is not None: bad &= only
        ys, xs = np.nonzero(bad); new = key.copy()
        for y, x in zip(ys, xs):
            v = nb[:, y, x]; v = v[v >= 0]
            if len(v): u, c = np.unique(v, return_counts=True); new[y, x] = u[c.argmax()]
        key = new
    return key

def prep(frames, lit=False, mats=9, sat=1.0):
    """what is the same at every size: the paint, the light, the materials and their ramps"""
    U = [unpack(f) for f in frames]; P = []
    for a, on, nr, part, dep in U:
        L = np.clip((nr * LIGHT).sum(-1), 0, 1); P.append((calm(np.clip(lum(a)[..., None] + (a - lum(a)[..., None]) * sat if sat != 1 else a / (0.52 + 0.62 * L)[..., None] if lit else a, 0, 1), on, part), on, nr, part, dep, calm(np.repeat(L[..., None], 3, -1), on, part, 2, 2, 0.05)[..., 0]))
    X = np.concatenate([p[0][p[1]] for p in P]); C, M = cluster(X, mats); return P, C, [ramp(m) for m in M]

def style(pre, s, ink=INK):
    P, C, RP = pre; K = len(C); cells = []
    for alb, on, nr, part, dep, L in P:
        lab = ((feat(alb)[:, :, None] - C[None, None]) ** 2).sum(-1).argmin(-1); q, full = vote(lab, on, s, K); solid = full >= 0.40
        # thin things keep their line: a pixel under half full still counts where nothing beside it does
        thin = (full > 0.24) & ~solid & ~np.stack([sh(solid, d, False) for d in N4]).any(0); solid |= thin
        gone = solid & ~np.stack([sh(solid, d, False) for d in N8]).any(0); solid &= ~gone
        share = np.bincount(lab[on], minlength=K) / max(1, on.sum()); m = (q * (1 + 0.55 * np.exp(-share * 14))).argmax(-1); m[~solid] = -1; m = despeck(m, solid, N8 if s <= 20 else N4)
        t = mean(L, on, s); fold = mean(nr, on, s); fold /= np.maximum(1e-6, np.linalg.norm(fold, axis=-1, keepdims=True)); D = mean(dep, on, s) * 3
        tone = np.digitize(t, (0.10, 0.35, 0.80)); tone[~solid] = -1
        tone = despeck(tone, solid, N4, 3); key = np.where(solid, m * 8 + tone, -1); key = despeck(key, solid, N8, 1); m, tone = np.where(solid, key // 8, -1), np.where(solid, key % 8, -1)
        # where one part stands before another the farther one falls into shade; a fold catches a lit lip
        ids, pc = np.unique(part[on], return_inverse=True); pl = np.zeros(part.shape, int); pl[on] = pc.ravel(); pt = np.where(solid, vote(pl, on, s, len(ids))[0].argmax(-1), -1)
        dark = np.zeros((s, s), bool); lip = np.zeros((s, s), bool)
        for d in N4:
            o = sh(solid, d, False); far = solid & o & (sh(pt, d, -1) != pt) & (sh(D, d, 0) - D < -(3.2 if s <= 20 else 2.2)); dark |= far
        up = solid & (~sh(solid, (-1, 0), False) | ~sh(solid, (0, -1), False)); dn = solid & ~up & (~sh(solid, (1, 0), False) | ~sh(solid, (0, 1), False)); lip = up & ~dark
        body = np.minimum(np.stack([sh(solid, d, False) for d in N4]).sum(0), 9) >= 2
        tone = np.where(dark, np.maximum(0, tone - 1), tone); tone = np.where(lip & body, np.minimum(4, tone + 1), tone); tone = np.where(dn, np.maximum(0, tone - 1), tone)
        rgb = np.zeros((s + 4, s + 4, 4)); tab = np.array(RP); c = tab[np.maximum(0, m), np.maximum(0, tone)]; big = np.pad(solid, 2); rgb[2:-2, 2:-2][solid] = np.concatenate([c[solid], np.ones((solid.sum(), 1))], 1)
        ring = ~big & np.stack([sh(big, d, False) for d in N4]).any(0); src = np.zeros((s + 4, s + 4, 3)); w = np.zeros((s + 4, s + 4))
        for d in N4: g = sh(big, d, False); src += np.stack([sh(rgb[..., j], d, 0) for j in range(3)], -1); w += g
        src = src / np.maximum(1, w)[..., None]; rgb[ring, :3] = ink * 0.84 + src[ring] * 0.16; rgb[ring, 3] = 1; cells.append(rgb)
    return np.concatenate(cells, 1)
