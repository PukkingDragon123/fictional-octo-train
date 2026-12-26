"""
THE HALL'S SURFACES: concrete, tiles, painted steel, wallpaper. Each Poly Haven texture (CC0) is brought down to the
game's texels, its relief lit into it from its normal map, and reduced to a short palette; its polish goes in the alpha.
A few (the cut concrete, the wallpaper, the carpet, the ceiling tiles) are painted here. One strip of 512 px squares:
public/models/hall/tiles.webp (the runtime loads it as a texture array; LAYERS gives the order and the metres a square covers).
    python tiles.py <sources dir> <out.png>
"""
import sys, os, math
import numpy as np
from PIL import Image
N = 512
rng = np.random.default_rng(5)
def load(src, n, k, size=N):
    f = os.path.join(src, 'tex', n, k + '.jpg')
    if not os.path.exists(f): return None
    return np.asarray(Image.open(f).convert('RGB').resize((size, size), Image.BOX), np.float32) / 255
lum = lambda c: c @ np.array([.3, .59, .11], np.float32)
def noise(f, oct=4, s=0, n=N):
    """tileable value noise, 0..1"""
    out = np.zeros((n, n)); a = 1.0; tot = 0; r = np.random.default_rng(100 + s)
    for o in range(oct):
        q = max(1, int(f * 2 ** o)); g = r.random((q, q)); t = np.arange(n) / n * q; i = np.floor(t).astype(int); u = t - i; u = u * u * (3 - 2 * u); i1 = (i + 1) % q; i = i % q
        A = g[np.ix_(i, i)]; B = g[np.ix_(i, i1)]; C = g[np.ix_(i1, i)]; D = g[np.ix_(i1, i1)]; U = u[None, :]; V = u[:, None]
        out += a * ((A * (1 - U) + B * U) * (1 - V) + (C * (1 - U) + D * U) * V); tot += a; a *= .5
    return out / tot
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def mix(a, b, t): return a * (1 - t[..., None]) + np.asarray(b, np.float32) * t[..., None]
def hx(h): return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], np.float32) / 255
def pal(c, k, gloss):
    im = Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).quantize(k, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE).convert('RGB')
    a = (np.clip(gloss, 0, 1) * 15).round() / 15 * 255
    return np.dstack([np.asarray(im), a.astype(np.uint8)])
def photo(src, n, sat=1.0, mul=(1, 1, 1), con=1.0, relief=1.0, k=40, g=(0.1, 0.5), base=None, target=None):
    """a photographed surface; base: recoloured (its own light and dark kept) to this colour; target: its mean brightness"""
    c = load(src, n, 'diff'); nr = load(src, n, 'nor'); ao = load(src, n, 'ao'); ro = load(src, n, 'rough')
    L = lum(c)[..., None]
    if base is not None: r = L / max(.02, L.mean()); own = np.clip((c - L) * 0.25, -.06, .06); c = hx(base) * r ** con + own
    else: c = L + (c - L) * sat; c = np.clip((c - L.mean()) * con + L.mean(), 0, 1)
    if target: c = c * target / max(.02, lum(c).mean())
    c = c * np.array(mul, np.float32)
    if nr is not None: v = nr * 2 - 1; d = v @ np.array([-.35, .62, .70], np.float32) / .70; c = c * np.clip(1 + (d - 1) * relief, .35, 1.6)[..., None]
    if ao is not None: c = c * (0.45 + 0.55 * ao[..., :1])
    gl = np.full((N, N), .3) if ro is None else 1 - ro[..., 0]; gl = g[0] + (g[1] - g[0]) * (gl - gl.min()) / max(1e-3, gl.max() - gl.min())
    return pal(c, k, gl)
def aggregate(span=3.2):
    """concrete sawn through: mortar with its stones cut flat, air bubbles, a paler skin of dust"""
    base = 0.50 + 0.10 * (noise(6, 5, 1) - .5) + 0.05 * (rng.random((N, N)) - .5); c = np.dstack([base * 1.0, base * .975, base * .93]).astype(np.float32); X, Y = np.meshgrid(np.arange(N), np.arange(N))
    cols = [0x8d8a86, 0x6b6660, 0xa59c8e, 0x4e4a48, 0x7d6a58, 0xb8b2a6, 0x5e6468, 0x94887c]
    for i in range(1500):
        r = 1.0 + 4.6 * rng.random() ** 2.2; cx, cy = rng.random(2) * N; a = rng.random() * 3.14; e = .6 + .4 * rng.random(); R = int(r * 1.7) + 2; ys = np.arange(int(cy) - R, int(cy) + R + 1); xs = np.arange(int(cx) - R, int(cx) + R + 1); dx, dy = np.meshgrid(xs - cx, ys - cy)
        u, v = dx * math.cos(a) + dy * math.sin(a), (-dx * math.sin(a) + dy * math.cos(a)) / e; th = np.arctan2(v, u); d = np.hypot(u, v) * (1 + .16 * np.sin(th * 3 + i) + .1 * np.sin(th * 5 + i * 2)); m = d < r; h = hx(cols[i % 8]) * (.82 + .3 * rng.random()); yy, xx = np.ix_(ys % N, xs % N); q = c[yy, xx]
        lit = np.where(dy - dx * .5 < -r * .35, 1.16, np.where(dy > r * .45, .84, 1.0)); q[m] = (h * lit[..., None])[m]; rim = (d >= r) & (d < r + .9); q[rim] *= .78; c[yy, xx] = q
    for i in range(500): x, y = rng.integers(0, N, 2); c[y, x] *= .45; c[(y + 1) % N, x] *= 1.12
    c *= (0.9 + .2 * noise(3, 3, 9))[..., None]; return pal(c, 48, np.full((N, N), .12))
def wallpaper():
    """the paper of Level 0: a damp mustard ground, faint stripes with small chevrons between them, seams, stains"""
    X, Y = np.meshgrid(np.arange(N), np.arange(N)); c = np.tile(hx(0xc3aa5c), (N, N, 1)); f = noise(10, 4, 21); c = c * (.93 + .14 * f)[..., None]
    p = 32; x = X % p; stripe = (x < 2) | ((x >= 14) & (x < 16)); c = mix(c, hx(0x9c8440), stripe * .55); band = (x >= 2) & (x < 14)
    ch = ((Y + np.abs(x - 7.5).astype(int)) % 16); c = mix(c, hx(0xa48c48), (band & (ch < 2)) * .6); c = mix(c, hx(0xd9c47c), (band & (ch == 2)) * .4)
    dia = (np.abs(x - 23) + np.abs(Y % 32 - 16)); c = mix(c, hx(0x9a8038), ((x >= 16) & (dia < 5)) * .6); c = mix(c, hx(0xdccb88), ((x >= 16) & (dia < 2)) * .7)
    for sx in (0, 256): c[:, sx] *= .62; c[:, sx + 1] *= 1.10
    d = noise(3, 5, 33); c = mix(c, hx(0x6e5626), ss(.58, .82, d) * .55); run = noise(24, 2, 40)[0][None, :] * noise(2, 4, 41); c = mix(c, hx(0x5e4a22), ss(.36, .62, run) * .5); c = mix(c, hx(0xe2d6a0), ss(.66, .8, noise(5, 5, 50)) * .25)
    return pal(c, 40, np.full((N, N), .10))
def carpet():
    c = np.tile(hx(0x9a8752), (N, N, 1)); r = rng.random((N, N)); c = c * (.80 + .36 * r)[..., None]; X, Y = np.meshgrid(np.arange(N), np.arange(N)); c = c * np.where((X + Y * 2) % 4 == 0, .86, 1.03)[..., None]
    c = mix(c, hx(0x4e4020), ss(.52, .8, noise(3, 5, 61)) * .6); c = mix(c, hx(0xb6a672), ss(.6, .8, noise(6, 4, 62)) * .35); return pal(c, 36, np.full((N, N), .03))
def ceiling():
    """mineral tiles in a painted grid: 0.6 m, four to a square, pinholes, brown rings of old leaks"""
    X, Y = np.meshgrid(np.arange(N), np.arange(N)); q = N // 4; c = np.tile(hx(0xc2bda8), (N, N, 1)); t = rng.random((4, 4)); c = c * (.92 + .12 * t[Y // q, X // q])[..., None] * (.95 + .1 * noise(16, 3, 71))[..., None]
    h = rng.random((N, N)) > .955; c[h] *= .6; x, y = X % q, Y % q; c = np.where(((x < 5) | (y < 5))[..., None], hx(0xd6d2c4), c); c = np.where(((x == 5) | (y == 5))[..., None], hx(0x6a6456), c); c = np.where(((x == 0) | (y == 0))[..., None], hx(0x8d8878), c)
    for i in range(3): cx, cy, r = rng.random() * N, rng.random() * N, 26 + 40 * rng.random(); d = np.hypot((X - cx + N / 2) % N - N / 2, (Y - cy + N / 2) % N - N / 2) + (noise(8, 4, 80 + i) - .5) * 26; c = mix(c, hx(0x9a7a3c), (ss(r, r - 6, d) * .35 + ss(5, 0, np.abs(d - r)) * .5))
    return pal(c, 32, np.full((N, N), .06))
LAYERS = [('panel', 4.4), ('rough', 3.6), ('smooth', 3.0), ('floor', 1.92), ('cut', 3.2), ('screed', 2.0), ('paper', 2.13), ('carpet', 2.0), ('ctile', 2.4), ('steel', 2.4), ('tread', 1.2), ('white', 2.4), ('iron', 2.4), ('slate', 2.4), ('plaster', 3.0), ('deck', 2.0)]
def main(src, out):
    P = lambda n, **o: photo(src, n, **o)
    L = [P('concrete_slab_wall', sat=.8, target=.47, con=1.15, relief=1.2, g=(.05, .3)), P('concrete_layers_02', sat=.7, target=.40, con=1.35, relief=1.3, g=(.03, .2)), P('concrete_wall_009', sat=.7, target=.45, con=1.25, relief=1.3, g=(.05, .3)),
         P('floor_tiles_06', sat=.45, con=1.15, target=.42, relief=1.2, k=56, g=(.35, .95)), aggregate(), P('granular_concrete', sat=.6, target=.36, con=1.5, relief=1.6, g=(0, .1)), wallpaper(), carpet(), ceiling(),
         P('blue_metal_plate', base=0x6f7a80, con=.8, relief=1.0, g=(.3, .7)), P('metal_plate', base=0x575c60, con=.7, relief=1.5, g=(.35, .8)), P('long_white_tiles', sat=.5, target=.66, con=1.2, relief=1.0, g=(.3, .9)), P('metal_plate_02', base=0x4c5054, con=.9, relief=1.2, g=(.3, .7)),
         P('granite_tile', sat=.5, con=1.5, target=.26, relief=1.6, g=(.4, .9)), P('white_plaster_02', sat=.6, target=.58, con=1.3, relief=1.4, g=(.05, .2)), P('corrugated_iron', base=0x80868a, con=1.6, relief=1.6, g=(.3, .7))]
    # (the strip is 4 squares wide)
    S = np.zeros((N * 4, N * 4, 4), np.uint8)
    for i, t in enumerate(L): S[i // 4 * N:i // 4 * N + N, i % 4 * N:i % 4 * N + N] = t
    Image.fromarray(S[..., :3]).save(out, lossless=True, quality=90, method=5); Image.fromarray(S[..., 3]).resize((N * 2, N * 2), Image.BOX).quantize(16).convert('L').save(os.path.join(os.path.dirname(out), 'gloss.png'), optimize=True); print('tiles', len(L), os.path.getsize(out) // 1024, 'KB')
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
