"""
THE ITEM ICONS' OWN FINISH (src/ui/icons.ts reduce + creaseMap + post), for pictures rendered in Blender: every screen
object goes through this one pass, so the bars, the marks on the watch and the things in the pack are one hand's work.
One pixel is the mean of the samples of whatever fills most of it (edges stay hard); each part is reduced to a small
palette of its own; folds are inked; the top left edge catches light; the outline is a dark tone of what it touches.
"""
import numpy as np
BAY = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16
INKC = np.array([0x07, 0x06, 0x0a]) / 255; LW = np.array([0.3, 0.59, 0.11]); DW = np.array([0.9, 1.2, 0.7])

def reduce(a, n, i, w, h):
    """a, n, i: colour, view normals and part index (0..255) at ss x; -> rgb 0..1, solid, part, normal, depth"""
    ss = a.shape[0] // h; blk = lambda q: q.reshape(h, ss, w, ss, -1).transpose(0, 2, 1, 3, 4).reshape(h, w, ss * ss, -1).astype(np.float32)
    A, N, I = blk(a), blk(n), blk(i); on = A[..., 3] > 128; part = (np.round((I[..., 0] - 1) / 4) + 64 * np.round((I[..., 1] - 1) / 4)).astype(int); part[~on] = -1
    s = np.sort(part, -1); best = np.full((h, w), -1); cnt = np.zeros((h, w), int)
    for k in range(ss * ss):
        c = (part == s[..., k:k + 1]).sum(-1) * (s[..., k] >= 0); m = c > cnt; best[m] = s[..., k][m]; cnt[m] = c[m]
    solid = on.sum(-1) >= ss * ss * 0.4; sel = (part == best[..., None]) & on; wt = sel[..., None] / np.maximum(1, sel.sum(-1))[..., None, None]
    nn = ((N[..., :3] / 127.5 - 1) * wt).sum(2); nn /= np.maximum(1e-6, np.linalg.norm(nn, axis=-1, keepdims=True)); best[~solid] = -1
    return (A[..., :3] * wt).sum(2) / 255, solid, best, nn, (I[..., 2:3] * wt).sum((2, 3))

def punch(c, sat=1.18, con=1.08, mid=0.5): l = (c * LW).sum(-1, keepdims=True); return np.clip(mid + (l + (c - l) * sat - mid) * con, 0, 1)

def kmeans(X, k, it=9):
    if len(X) <= k: return X.copy()
    o = X[np.argsort((X * LW).sum(1))]; C = o[((np.arange(k) + 0.5) / k * len(o)).astype(int)].copy()
    for _ in range(it):
        g = (((X[:, None] - C[None]) ** 2) * DW).sum(-1).argmin(1)
        for j in range(k):
            m = g == j
            if m.any(): C[j] = X[m].mean(0)
    return C

def palettes(pics, groups=None, per=1.0, lo=4, hi=13):
    """pics: [(rgb, part)], the colours each part may use, shared by every picture it is in; groups folds part ids together"""
    ids = np.unique(np.concatenate([p[p >= 0].ravel() for _, p in pics])); P = {}
    fold = groups or (lambda q: q); by = {}
    for q in ids: by.setdefault(fold(int(q)), []).append(int(q))
    for g, qs in by.items():
        X = np.concatenate([c[np.isin(p, qs)] for c, p in pics]); n = len(X) / len(pics); k = int(np.clip(round(2.4 + per * n ** 0.42), lo, hi)); C = kmeans(X[np.random.RandomState(3).permutation(len(X))[:2600]], k)
        for q in qs: P[q] = C
    return P

def finish(rgb, solid, part, nrm, dep, P, crease=0.42, seam=0.62, gap=1.6, dith=0.2, outline=True, lip=0.22):
    h, w = solid.shape; out = np.zeros((h, w, 3)); yy, xx = np.mgrid[0:h, 0:w]; bay = BAY[yy & 3, xx & 3]
    for q in np.unique(part[part >= 0]):
        m = part == q; C = P[q]; d = (((rgb[m][:, None] - C[None]) ** 2) * DW).sum(-1); o = np.argsort(d, 1); r = np.arange(len(d)); b1 = np.sqrt(d[r, o[:, 0]])
        if len(C) > 1: b2 = np.sqrt(d[r, o[:, 1]]); sw = b1 / (b1 + b2 + 1e-6) > 0.34 + bay[m] * dith; out[m] = C[np.where(sw, o[:, 1], o[:, 0])]
        else: out[m] = C[0]
    ink = np.zeros((h, w))
    for ax, k in ((1, 0), (0, 1)):
        A = [slice(None)] * 2; Bq = [slice(None)] * 2; A[ax] = slice(0, -1); Bq[ax] = slice(1, None); A, Bq = tuple(A), tuple(Bq)
        both = solid[A] & solid[Bq]; same = part[A] == part[Bq]; dt = (nrm[A] * nrm[Bq]).sum(-1); fold = both & same & (dt < 0.6)
        first = nrm[A][..., k] < nrm[Bq][..., k] if ax == 1 else -nrm[A][..., 1] > -nrm[Bq][..., 1]
        dz = dep[Bq] - dep[A]; edge = both & ~same & (np.abs(dz) > gap)                        # the farther one takes the line
        for mk, amt, fa in ((fold, crease, first), (edge, seam, dz < 0)):
            ia, ib = ink[A], ink[Bq]; ia[mk & fa] = np.maximum(ia[mk & fa], amt); ib[mk & ~fa] = np.maximum(ib[mk & ~fa], amt)
    out = out * (1 - ink[..., None]) + INKC * ink[..., None]
    pad = lambda m, dy, dx: np.pad(m, 1)[1 + dy:1 + dy + h, 1 + dx:1 + dx + w]
    tl = solid & (~pad(solid, -1, 0) | ~pad(solid, 0, -1)); br = solid & ~tl & (~pad(solid, 1, 0) | ~pad(solid, 0, 1)); out[tl] = out[tl] * (1 - lip) + np.array([1, 0.965, 0.88]) * lip; out[br] *= 1 - lip
    res = np.zeros((h, w, 4)); res[solid, :3] = out[solid]; res[solid, 3] = 1
    if outline:
        done = solid.copy()
        for dy, dx, sh in ((1, 0, 0.74), (0, 1, 0.74), (0, -1, 0.86), (-1, 0, 0.86)):
            nb = pad(solid, dy, dx) & ~done; src = np.stack([pad(out[..., c], dy, dx) for c in range(3)], -1); res[nb, :3] = src[nb] * (1 - sh) + INKC * sh; res[nb, 3] = 1; done |= nb
    return res
