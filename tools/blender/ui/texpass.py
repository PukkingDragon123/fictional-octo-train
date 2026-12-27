"""
THE PAINTED TEXTURE of the pack's window: pixel by pixel, the way the hotbar's metal is done. A clean flat picture (./packui.py through ./stylepass.py) goes in;
out comes gunmetal in nine tones with a dithered grain, a seam pressed along its rim, dirt run down from the bolts, rust where the paint is off, worn dark
matting in the bays. Nothing in it is lighter than bare metal: no white specks, no patches.
"""
import numpy as np
LW = np.array([0.3, 0.59, 0.11]); hx = lambda *q: np.array([[(h >> 16) & 255, (h >> 8) & 255, h & 255] for h in q], float) / 255
STEEL = hx(0x0f1013, 0x191b1e, 0x25282b, 0x32373a, 0x40474a, 0x505857, 0x646c68, 0x7f857c, 0x9d9f90)
BED = hx(0x08080a, 0x0d0e10, 0x131517, 0x1a1c1d, 0x222423)
BRASS = hx(0x1e1208, 0x3c240e, 0x633d14, 0x8c5a1c, 0xb07a2a, 0xcf9d44)
RUST = hx(0x23110c, 0x43200f, 0x6b3215, 0x8c4a20)
B4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16 - 0.5
def noise(r, h, w, sy, sx):
    """soft noise, a cell sy by sx pixels, 0..1"""
    g = r.rand(int(h / sy) + 3, int(w / sx) + 3); y, x = np.arange(h) / sy, np.arange(w) / sx; y0, x0 = y.astype(int), x.astype(int); f = lambda t: t * t * (3 - 2 * t); a, b = f(y - y0)[:, None], f(x - x0)[None]
    return (g[y0][:, x0] * (1 - b) + g[y0][:, x0 + 1] * b) * (1 - a) + (g[y0 + 1][:, x0] * (1 - b) + g[y0 + 1][:, x0 + 1] * b) * a
def off(m, dy, dx, fill=False): q = np.pad(m, 8, constant_values=fill); return q[8 + dy:8 + dy + m.shape[0], 8 + dx:8 + dx + m.shape[1]]
def dist(m, n):
    """how many steps in from the edge of m, up to n"""
    d = np.zeros(m.shape, int); q = m.copy()
    for k in range(n): d += q; q = q & off(q, 1, 0) & off(q, -1, 0) & off(q, 0, 1) & off(q, 0, -1)
    return d
def paint(im, seed=1, bolts=()):
    """im (h, w, 4) 0..1, the flat picture -> the same, textured"""
    r = np.random.RandomState(seed); h, w = im.shape[:2]; c = im[..., :3]; on = im[..., 3] > 0.5; L = (c * LW).sum(-1); warm = c[..., 0] - c[..., 2] > 0.18; bed = on & ~warm & (L < 0.115); st = on & ~bed & ~warm; yy, xx = np.mgrid[0:h, 0:w]; D = np.tile(B4, (h // 4 + 1, w // 4 + 1))[:h, :w]
    ed = dist(on, 9); inner = dist(bed, 5); bed &= dist(bed, 3) > 0; big = bed & (sum(off(inner >= 4, dy, dx) for dy in range(-4, 5) for dx in range(-4, 5)) > 0); line = bed & ~big; out = np.zeros((h, w, 3))
    near = np.stack([off(big, dy, dx) for dy, dx in ((3, 0), (-3, 0), (0, 3), (0, -3))]).any(0)
    # steel: its own tone, a slow fall of light, dirt in long upright runs, a fine grain
    lv = np.interp(L, (0.0, 0.10, 0.18, 0.27, 0.40, 0.52, 0.64), (0.0, 1.0, 2.5, 3.8, 5.0, 5.7, 6.4)); face = st & (L > 0.2) & (L < 0.36)
    lv += (0.5 - yy / h) * 0.9 + (noise(r, h, w, 34, 5) - 0.5) * 1.5 + (noise(r, h, w, 9, 14) - 0.5) * 0.8 + (r.rand(h, w) - 0.5) * 0.35
    lv = np.where(face & (ed == 5), lv - 1.9, np.where(face & (ed == 6), lv + 1.0, lv))      # the seam pressed along the rim
    for by, bx in bolts:      # what the water carried down from each bolt
        n = r.randint(7, 24); k = r.randint(-1, 2); t = np.arange(n)
        for j in t:
            y, x = by + 3 + j, bx + k + (j > n // 2 and r.rand() < 0.1)
            if 0 <= y < h and 0 <= x < w and face[y, x]: lv[y, x] -= 1.5 * (1 - j / n) + 0.2
    out[st] = STEEL[np.clip(np.round(lv + D * 0.9), 0, 7).astype(int)][st]
    # rust: small chips with a torn edge, most of them on rims and corners; the metal above one bends to a lip, a stain runs from it
    want = st & (L > 0.17); wgt = want * (0.05 + 0.9 * (ed <= 4) + 0.55 * near); p = (wgt / wgt.sum()).ravel(); rust = np.full((h, w), -1); stain = np.zeros((h, w))
    for s in r.choice(h * w, int(want.sum() / 170), p=p):
        y, x = divmod(s, w); n = int(r.choice([1, 1, 2, 3, 4, 6, 9], p=[.10, .12, .20, .20, .17, .13, .08])); run = [(y, x)]
        for _ in range(n): q = run[r.randint(len(run))]; d = ((0, 1), (0, -1), (1, 0), (0, 1), (-1, 0))[r.randint(5)]; run.append((q[0] + d[0], q[1] + d[1]))
        for a, b in run:
            if 0 <= a < h and 0 <= b < w and want[a, b]: rust[a, b] = 2 if r.rand() < 0.55 else 1 if r.rand() < 0.7 else 3
        if n >= 3 and r.rand() < 0.7:
            for j in range(r.randint(4, 15)):
                if y + 1 + j < h: stain[y + 1 + j, x] = max(stain[y + 1 + j, x], 0.85 - j * 0.055)
    lip = want & (rust < 0) & off(rust >= 1, 1, 0, False) & (r.rand(h, w) < 0.6); out[lip] = STEEL[7]; dk = want & (rust < 0) & off(rust >= 1, -1, 0, False); out[dk] = STEEL[2]
    sg = st & (rust < 0) & (stain + D * 0.7 > 0.35); out[sg] = out[sg] * 0.5 + RUST[2] * 0.42; m = rust >= 0; out[m] = RUST[np.clip(rust, 0, 3)][m]
    for _ in range(int(want.sum() / 2600)):      # scratches: broken hair lines, one tone up
        y, x, a, n = r.randint(h), r.randint(w), r.choice([-0.5, -0.33, 0.4, 0.2]), r.randint(6, 22)
        for j in range(n):
            q, z = int(y + j * a), x + j
            if 0 <= q < h and 0 <= z < w and face[q, z] and rust[q, z] < 0 and r.rand() < 0.75: out[q, z] = STEEL[min(8, int(np.clip(round(lv[q, z]), 0, 8)) + 1)]
    # the bays: a dark ribbed mat, deep under the top and left edge, dusty at the foot
    b = 1.7 + (noise(r, h, w, 12, 12) - 0.5) * 1.6 + ((xx + yy) % 4 == 0) * 0.75 + ((xx - yy) % 4 == 0) * 0.45 + (r.rand(h, w) - 0.5) * 0.5
    for k, v in ((1, 1.9), (2, 1.5), (3, 1.0), (4, 0.5)): b -= big * (~off(big, -k, 0) * v / 1.6 + ~off(big, 0, -k) * v / 2.2)
    b += big * (~off(big, 3, 0)) * 0.7; out[big] = BED[np.clip(np.round(b + D * 0.8), 0, 4).astype(int)][big]; out[line] = STEEL[0]
    bl = np.interp(L, (0.05, 0.2, 0.4, 0.6, 0.75), (0.2, 1.6, 3.1, 4.2, 5)) + (noise(r, h, w, 5, 3) - 0.5) * 2.4; out[on & warm] = BRASS[np.clip(np.round(bl + D * 0.8), 0, 5).astype(int)][on & warm]
    return np.dstack([out, im[..., 3]])

CANVAS = hx(0x0c0c11, 0x181b21, 0x262b32, 0x353d44, 0x465056, 0x586266, 0x6e7674)
OCHRE = hx(0x1c1009, 0x3f2913, 0x6a481e, 0x92692a, 0xb58a3a, 0xcfa94f)
LEATH = hx(0x140b09, 0x2a1510, 0x472418, 0x693923, 0x8a5332)

def soft(f, s, name='slate'):
    """a cloth thing (./packreal.py's pack) at s pixels: f = (3, R, R, 4) its bare paint, its normals, its depth. Dark canvas with a weave, seams sunk, worn folds"""
    import stylepass as Z
    a, on, nr, part, dep = Z.unpack(f); R = a.shape[0]; q = np.zeros((s, s)); t = np.zeros((s, s)); k = np.arange(R) * s // R; y_, x_ = np.meshgrid(k, k, indexing='ij'); np.add.at(q, (y_, x_), on); np.add.at(t, (y_, x_), 1); full = q / t; solid = full >= 0.42; solid |= (full > 0.26) & ~np.stack([off(solid, *d) for d in Z.N4]).any(0); solid &= np.stack([off(solid, *d) for d in Z.N8]).any(0)
    c, n, z = Z.mean(a, on, s), Z.mean(nr, on, s), Z.mean(dep, on, s) * 3; n /= np.maximum(1e-6, np.linalg.norm(n, axis=-1, keepdims=True)); L = np.clip((n * Z.LIGHT).sum(-1), 0, 1); g = (c * LW).sum(-1)
    yellow = solid & (c[..., 0] - c[..., 2] > 0.16); tag = solid & ~yellow & (g > 0.62); body = solid & ~yellow & ~tag; r = np.random.RandomState(7); yy, xx = np.mgrid[0:s, 0:s]; D = np.tile(B4, (s // 4 + 1, s // 4 + 1))[:s, :s]; big = s > 40
    # the paint's own small darks and lights (webbing, zips, stitching) against what is round them
    m = solid.astype(float); w = max(1, s // 22); bl = lambda v: sum(np.roll(v * m, (i, j), (0, 1)) for i in range(-w, w + 1) for j in range(-w, w + 1)) / np.maximum(1, sum(np.roll(m, (i, j), (0, 1)) for i in range(-w, w + 1) for j in range(-w, w + 1))); fine = np.clip((g - bl(g)) / 0.07, -1.6, 1.3); ref = np.median(g[body])
    # how far a thing stands before its neighbours: the lip of a pouch, the dark under it
    shade = np.zeros((s, s)); 
    for d in ((-1, 0), (0, -1), (-1, -1)): shade += np.where(off(solid, *d) & solid & (off_(z, d) - z > 1.4), 0.8, 0)
    lipx = solid & off(solid, 1, 0) & ((n[..., 1] > 0.45)); tone = (0.85 if big else 1.15) + 4.4 * L ** 1.1 + fine * (1.15 if big else 0.7) - np.minimum(shade, 1.5) + 0.35 * lipx + np.clip((g - ref) * 3, -0.8, 0.5) * body
    if big: tone += ((xx + yy) % 2 == 0) * 0.34 - 0.17 + (noise(r, s, s, 11, 9) - 0.5) * 0.9 + (r.rand(s, s) - 0.5) * 0.3 - np.clip((yy / s - 0.80) * 5, 0, 1) * 0.6      # weave, dust and damp, the scuffed foot
    tone += D * (0.75 if big else 0.4); out = np.zeros((s, s, 3)); T = CANVAS
    out[body] = T[np.clip(np.round(tone), 0, 6).astype(int)][body]; out[yellow] = OCHRE[np.clip(np.round(tone * 0.92 + 0.35), 0, 5).astype(int)][yellow]; out[tag] = LEATH[np.clip(np.round(tone * 0.8 + 0.6), 1, 4).astype(int)][tag]
    im = np.zeros((s + 4, s + 4, 4)); im[2:-2, 2:-2][solid] = np.concatenate([out[solid], np.ones((solid.sum(), 1))], 1); B = np.pad(solid, 2); ring = ~B & np.stack([off(B, *d) for d in Z.N4]).any(0); im[ring] = (0.043, 0.04, 0.055, 1); return im
def off_(v, d): return np.roll(v, (-d[0], -d[1]), (0, 1))
