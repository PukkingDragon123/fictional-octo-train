"""
THE UNIT'S HANDS AND ITS SLEEVE, for every first-person picture.  python hands.py <public/models/hand>
The shape is a scanned glove (Poly Haven "Garden Gloves 01", CC0), laid out flat: its joints are found on it, every part is
fitted to the bones of src/fp/handRig.ts and weighted to them softly, and it is painted again by where each texel sits on the
hand: a leather palm sewn to a knitted back, a rubber glove, a leather one, or (slimmer) bare skin with its nails, creases and
veins. The sleeve is a rubberised suit's: a tube with folds that gather at the elbow and at the wrist.
    HALL_SRC   src/garden_gloves_01/...  and  tex/<surface>/diff.jpg
"""
import os, sys, json, struct, io, math
import numpy as np
from PIL import Image
SRC, OUT = os.environ['HALL_SRC'], sys.argv[1]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(7)
unit = lambda v: v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True)); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); hexc = lambda h: np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], np.float32) / 255
# ------------------------------------------------------------------ the scan, turned to the rig's palm (fingers +y, palm +z, thumb +x)
B = open(f'{SRC}/src/garden_gloves_01/garden_gloves_01.bin', 'rb').read(); g = lambda o, n, k, t='<f4': np.frombuffer(B, t, n * k, o).reshape(n, k).copy()
P, UV, I = g(0, 3975, 3), g(95400, 3975, 2), g(127200, 20466, 1, '<u2').reshape(-1, 3); P = np.stack([-P[:, 0], P[:, 2], P[:, 1]], 1)
_, wi = np.unique(np.round(P * 20000).astype(int), axis=0, return_inverse=True); wi = wi.reshape(-1); par = np.arange(wi.max() + 1)
def root(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for t in wi[I]: par[root(t[0])] = root(t[1]); par[root(t[1])] = root(t[2])
R = np.array([root(a) for a in wi]); big = [k for k in np.unique(R) if (R == k).sum() > 1000]; A = min(big, key=lambda k: P[R == k][:, 0].mean() * -1 if False else abs(P[R == k][:, 0].min() + .062)); keep = (R == A)
tri = I[keep[I].all(1)]; ids, tri = np.unique(tri, return_inverse=True); tri = tri.reshape(-1, 3); P, UV, wi = P[ids], UV[ids], np.unique(wi[ids], return_inverse=True)[1].reshape(-1); print('glove', len(P), len(tri), P.min(0).round(3), P.max(0).round(3))
nw = wi.max() + 1; W0 = np.zeros((nw, 3)); W0[wi] = P  # welded corners
E = np.unique(np.sort(np.concatenate([wi[tri][:, [0, 1]], wi[tri][:, [1, 2]], wi[tri][:, [2, 0]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]
def relax(a, n, k=.5):
    for _ in range(n): s = np.zeros_like(a); c = np.zeros(nw); np.add.at(s, E[:, 0], a[E[:, 1]]); np.add.at(s, E[:, 1], a[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); a = a * (1 - k) + s / np.maximum(1, c)[:, None] * k
    return a
# ------------------------------------------------------------------ its joints, and the rig's
SC = [((.0565, .040), (.0845, .1285)), ((.0335, .046), (.0550, .1515)), ((.0060, .044), (.0250, .1490)), ((-.0165, .036), (-.0080, .1285))]; THS = [(.026, -.040), (.066, -.007), (.0845, .0205), (.1040, .0498)]
FING = [dict(x=.0285, y=.088, z=.0005, len=(.041, .025, .02), w=.0098, t=.0088), dict(x=.0095, y=.092, z=0, len=(.045, .028, .021), w=.0102, t=.0091), dict(x=-.0095, y=.089, z=0, len=(.042, .027, .02), w=.0096, t=.0086), dict(x=-.0275, y=.081, z=.0005, len=(.033, .02, .018), w=.0084, t=.0077)]
THUMB = dict(x=.021, y=.016, z=.008, len=(.04, .032, .027), w=.0112, t=.0098)
def midz(x, y, r=.006): d = np.hypot(W0[:, 0] - x, W0[:, 1] - y); q = W0[d < max(r, np.sort(d)[8])]; return (q[:, 2].min() + q[:, 2].max()) / 2
def chain(a, b, F): L = np.array(F['len']); T = L.sum() + F['w'] * .75; k = np.concatenate([[0], np.cumsum(L), [T]]) / T; a, b = np.array(a), np.array(b); return [np.array([*(a + (b - a) * q), 0]) for q in k]
J = [chain(a, b, F) for (a, b), F in zip(SC, FING)]; J.append([np.array([*p, 0]) for p in THS]); J[4].insert(3, J[4][2] + (J[4][3] - J[4][2]) * .79)
for c in J:
    for p in c: p[2] = midz(p[0], p[1])
    for k in range(1, len(c)): c[k][2] = c[k][2] * .5 + c[0][2] * .5
def axes(c, j, thumb):  # a bone's frame on the scan: y along it, z toward the pad
    y = unit(c[j + 1] - c[j]); z = np.array([-.42, .0, .9]) if thumb else np.array([0, 0, 1.0]); z = unit(z - y * (z @ y)); return np.stack([np.cross(y, z), y, z], 1)
# where the rig's bones rest when the mesh is tied to them
REST = dict(fan=[], thumb=None); bones = [(np.zeros(3), np.eye(3))]
for c, F in zip(J[:4], FING):
    d = c[4] - c[0]; a = math.atan2(-d[0], d[1]); REST['fan'].append(a); Rz = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); p = np.array([F['x'], F['y'], F['z']], float)
    for L in F['len']: bones.append((p.copy(), Rz)); p = p + Rz @ np.array([0, L, 0])
q0 = axes(J[4], 0, True); q1 = axes(J[4], 1, True); p = np.array([THUMB['x'], THUMB['y'], THUMB['z']]); TR = axes([J[4][0], J[4][3]], 0, True)
for L in THUMB['len']: bones.append((p.copy(), TR)); p = p + TR @ np.array([0, L, 0])
tr = TR; w_ = math.sqrt(max(0, 1 + tr[0, 0] + tr[1, 1] + tr[2, 2])) / 2; REST['thumb'] = [(tr[2, 1] - tr[1, 2]) / (4 * w_), (tr[0, 2] - tr[2, 0]) / (4 * w_), (tr[1, 0] - tr[0, 1]) / (4 * w_), w_]
# ------------------------------------------------------------------ weights: which finger, how far along it, and a soft hand-over at every joint
loc = []  # each corner in each chain's own frame: across, along, through
for k, c in enumerate(J): M = axes([c[0], c[4]], 0, k == 4); loc.append((W0 - c[0]) @ M)
half = [np.percentile(np.abs(l[(l[:, 1] > .035) & (l[:, 1] < .06) & (np.abs(l[:, 0]) < .013)][:, 0]), 96) for l in loc[:4]] + [.0125]; print('half widths', np.round(half, 4))
wt = np.zeros((nw, 16)); lat = np.stack([np.abs(l[:, 0]) / h for l, h in zip(loc[:4], half)], 1); web = np.array([.020, .017, .019, .020])
share = np.maximum(1e-4, 1 / (.15 + lat ** 4)); share /= share.sum(1, keepdims=True); own = np.eye(4)[lat.argmin(1)]
for f in range(4):
    c, l = J[f], loc[f]; al = l[:, 1]; k = own[:, f] * sm(.008, .022, al) + share[:, f] * (1 - sm(.008, .022, al)); on = k * sm(-.013, .013, al); s1, s2 = (np.linalg.norm(c[j] - c[0]) for j in (1, 2)); a, b = sm(s1 - .0075, s1 + .0075, al), sm(s2 - .006, s2 + .006, al); wt[:, 1 + f * 3] += on * (1 - a); wt[:, 2 + f * 3] += on * a * (1 - b); wt[:, 3 + f * 3] += on * a * b
c, l = J[4], loc[4]
def seg(a, b): d = b - a; t = np.clip(((W0 - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(W0 - a - t[:, None] * d, axis=1), t
d0, t0 = seg(c[0], c[1]); d1, t1 = seg(c[1], c[4]); idx = loc[0][:, 1]; far = sm(.004, .016, d0 * 0 + (W0[:, 0] - (.058 + (W0[:, 1] - .0) * .30)))  # past the web, the thumb's side
b0 = sm(.040, .014, d0) * sm(-.005, .030, t0 * np.linalg.norm(c[1] - c[0]) + .001) * (W0[:, 1] < .035); th = np.maximum(b0 * .8, sm(.017, .0135, d1) * (W0[:, 0] > .055)); lt = l[:, 1]; s1, s2 = np.linalg.norm(c[1] - c[0]), np.linalg.norm(c[2] - c[0]); a, b = sm(s1 - .010, s1 + .010, lt), sm(s2 - .0075, s2 + .0075, lt)
wt[:, :13] *= (1 - th)[:, None]; wt[:, 13] = th * (1 - a); wt[:, 14] = th * a * (1 - b); wt[:, 15] = th * a * b; wt[:, 0] = np.maximum(0, 1 - wt[:, 1:].sum(1)); wt = relax(wt, 3, .45); wt = np.maximum(0, wt); wt /= wt.sum(1, keepdims=True)
# ------------------------------------------------------------------ fitted to the rig: every bone carries its own part of the scan there
def fit(glove):
    pad = .0014 if glove else -.0002; out = np.zeros((nw, 3)); th = [np.percentile(np.abs(l[(l[:, 1] > .035) & (l[:, 1] < .06) & (np.abs(l[:, 0]) < .013)][:, 2] - np.median(l[(l[:, 1] > .035) & (l[:, 1] < .06) & (np.abs(l[:, 0]) < .013)][:, 2])), 97) for l in loc[:4]] + [.0115]
    wrist = np.array([-.0040, -.058, midz(-.004, -.058, .012)]); mid = (np.array(J[0][0]) + J[3][0]) / 2; kx = (FING[0]['x'] - FING[3]['x']) / (J[0][0][0] - J[3][0][0]); ky = .0865 / (mid[1] - wrist[1])
    q = W0 - np.array([0, 0, midz(.02, .0, .02)]); t = np.clip((W0[:, 1] - wrist[1]) / (mid[1] - wrist[1]), -1.2, 1.1); cx = wrist[0] + (mid[0] - wrist[0]) * t; full = (kx * 1.03 if glove else kx * .97); wide = np.where(t > 0, full + (.80 - full) * np.clip(1 - t, 0, 1) ** 1.5, .80) * (1 if glove else .96)
    out0 = np.stack([(W0[:, 0] - cx) * wide + (.0005) * t, (W0[:, 1] - wrist[1]) * ky, q[:, 2] * (.86 if glove else .74) + .0008], 1); out += out0 * wt[:, :1]
    for k, (c, F) in enumerate(zip(J, FING + [THUMB])):
        for j in range(3):
            b = 1 + k * 3 + j; o, Rr = bones[b]; M = axes([c[0], c[4]], 0, k == 4) if k < 4 else axes([c[j], c[j + 1]], 0, True); L = np.linalg.norm(c[j + 1] - c[j]); s = np.array([(F['w'] * (1 - j * .05) + pad) / half[k], F['len'][j] / L, (F['t'] * (1 - j * .05) + pad) / th[k]]); s[0] = min(s[0], 1.12); s[2] = min(s[2], 1.15); out += (((W0 - c[j]) @ M * s) @ Rr.T + o) * wt[:, b:b + 1]
    return out
def rounder(v, k):  # a scan lying flat is flat: the palm is given its heel, its mounts and its hollow, and the back its arch
    x, y, z = v.T; pal = wt[:, 0] + wt[:, 13] * .6; up = sm(-.004, .008, z); th = np.exp(-(((x - .020) / .013) ** 2 + ((y - .030) / .024) ** 2)); hy = np.exp(-(((x + .021) / .012) ** 2 + ((y - .032) / .030) ** 2)); kn = np.exp(-((y - .076) / .012) ** 2); ho = np.exp(-(((x + .001) / .013) ** 2 + ((y - .050) / .022) ** 2)); z2 = z + k * pal * up * (th * .0050 + hy * .0036 + kn * .0016 - ho * .0030)
    return np.stack([x, y, z2 - k * pal * (1 - up) * .0022 * np.exp(-(x / .030) ** 2) * sm(-.01, .03, y)], 1)
V = {'glove': rounder(relax(fit(True), 1, .25), 1.0), 'bare': rounder(relax(fit(False), 2, .35), 1.15)}
def normals(v): n = np.zeros((nw, 3)); t = v[wi[tri]]; f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); [np.add.at(n, wi[tri[:, k]], f) for k in range(3)]; return unit(n)
if (normals(V['glove'])[(W0[:, 2] > np.percentile(W0[:, 2], 90))][:, 2].mean()) < 0: tri = tri[:, ::-1]
N = {k: normals(v) for k, v in V.items()}; print('hand', V['glove'].min(0).round(3), V['glove'].max(0).round(3), 'bare', V['bare'].min(0).round(3), V['bare'].max(0).round(3), 'fan', np.round(REST['fan'], 2))
# ------------------------------------------------------------------ the picture's two halves, back and palm, set side by side
px = UV * 1024; par2 = np.arange(len(P))
def r2(a):
    while par2[a] != a: par2[a] = par2[par2[a]]; a = par2[a]
    return a
for t in tri: par2[r2(t[0])] = r2(t[1]); par2[r2(t[1])] = r2(t[2])
G = np.array([r2(a) for a in range(len(P))]); isl = [k for k in np.unique(G) if (G == k).sum() > 300]; keepv = np.isin(G, isl); tri = tri[keepv[tri].all(1)]; TW, TH = 1024, 640; nu = np.zeros_like(px); src = np.zeros((len(P), 2)); x0 = 4; k = .93
for q in sorted(isl, key=lambda q: px[G == q][:, 0].min()): m = G == q; lo, hi = px[m].min(0), px[m].max(0); nu[m] = (px[m] - lo) * k + [x0, 4]; x0 += (hi[0] - lo[0]) * k + 8
print('picture', x0, nu.max(0)); K = min(1, (TW - 4) / x0); nu *= K; assert nu[:, 1].max() < TH
def raster(att, W=TW, H=TH):
    """every texel's own value of the corners' attributes"""
    o = np.zeros((H, W, att.shape[1]), np.float32); on = np.zeros((H, W), bool)
    for t in tri:
        a, b, c = nu[t]; lo = np.maximum(0, np.floor(np.minimum(np.minimum(a, b), c) - 1)).astype(int); hi = np.minimum([W - 1, H - 1], np.ceil(np.maximum(np.maximum(a, b), c) + 1)).astype(int); X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1) + .5, np.arange(lo[1], hi[1] + 1) + .5); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; q = (u >= -.03) & (v >= -.03) & (u + v <= 1.03); val = att[t[0]] * (1 - u - v)[..., None] + att[t[1]] * u[..., None] + att[t[2]] * v[..., None]; s = (slice(lo[1], hi[1] + 1), slice(lo[0], hi[0] + 1)); o[s][q] = val[q]; on[s] |= q
    return o, on
def grow(a, on, n=10):
    a, on = a.copy(), on.copy()
    for _ in range(n):
        s = np.zeros_like(a); c = np.zeros(on.shape, np.float32)
        for d in ((0, 1), (1, 0), (0, -1), (-1, 0)): m = np.roll(on, d, (0, 1)); s += np.roll(a, d, (0, 1)) * (m[..., None] if a.ndim > 2 else m); c += m
        q = ~on & (c > 0); a[q] = s[q] / (c[q][:, None] if a.ndim > 2 else c[q]); on |= q
    return a
def dist(m, n):  # how many texels from the edge of m (inside positive), up to n
    d = np.zeros(m.shape, np.float32); a = m.copy(); b = ~m
    for i in range(n): d += a; d -= b; a = a & np.roll(a, 1, 0) & np.roll(a, -1, 0) & np.roll(a, 1, 1) & np.roll(a, -1, 1); b = b & np.roll(b, 1, 0) & np.roll(b, -1, 0) & np.roll(b, 1, 1) & np.roll(b, -1, 1)
    return d
def blur(a, r):
    from PIL import ImageFilter
    f = lambda q: np.asarray(Image.fromarray(q.astype(np.float32), 'F').resize((q.shape[1], q.shape[0])).filter(ImageFilter.GaussianBlur(r)) if False else gauss(q, r), np.float32); return f(a) if a.ndim == 2 else np.stack([f(a[..., i]) for i in range(a.shape[2])], 2)
def gauss(q, r): n = int(r * 3) + 1; k = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * r * r)); k /= k.sum(); q = np.apply_along_axis(lambda m: np.convolve(np.pad(m, n, 'edge'), k, 'valid'), 0, q); return np.apply_along_axis(lambda m: np.convolve(np.pad(m, n, 'edge'), k, 'valid'), 1, q)
def fbm(p, f, seed, oct=4):  # noise that lives on the hand, not on its picture
    r = np.random.default_rng(seed); s = 0; a = 1; t = 0
    for o in range(oct):
        T = r.random((32, 32, 32)).astype(np.float32); q = p * f * 2 ** o + r.random(3) * 32; i = np.floor(q).astype(int); w = q - i; w = w * w * (3 - 2 * w); v = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1): v = v + T[(i[..., 0] + dx) % 32, (i[..., 1] + dy) % 32, (i[..., 2] + dz) % 32] * (w[..., 0] if dx else 1 - w[..., 0]) * (w[..., 1] if dy else 1 - w[..., 1]) * (w[..., 2] if dz else 1 - w[..., 2])
        s = s + v * a; t += a; a *= .5
    return s / t
def tilt(h, st):  # a height picture as a normal picture
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * st; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * st; return unit(np.stack([-gx, gy, np.ones_like(h)], 2))
def bones_at(kind):
    pos, on = raster(np.concatenate([V[kind][wi], N[kind][wi], wt[wi], UV], 1).astype(np.float32)); pos = grow(pos, on, 8); p, n, w, uv = pos[..., :3], unit(pos[..., 3:6]), pos[..., 6:22], pos[..., 22:24]; L = []
    for k in range(5): o, Rr = bones[1 + k * 3]; L.append(((p - o) @ Rr, (n @ Rr)))
    return p, n, w, uv, on, L
def surface(name): return np.asarray(Image.open(f'{SRC}/tex/{name}/diff.jpg').convert('RGB'), np.float32) / 255
def tri3(tex, p, n, m):  # a surface laid on the hand from its three sides, m metres to a picture
    S = tex.shape[0]; f = lambda a, b: tex[(np.floor(a / m * S).astype(int)) % S, (np.floor(b / m * S).astype(int)) % S]; w = np.abs(n) ** 4; w /= np.maximum(1e-9, w.sum(-1, keepdims=True)); return f(p[..., 1], p[..., 2]) * w[..., :1] + f(p[..., 0], p[..., 2]) * w[..., 1:2] + f(p[..., 1], p[..., 0]) * w[..., 2:]
def stitch(d, p, off, wd, pitch, on=True):
    """a sewn line `off` texels inside an edge: thread and the holes between"""
    gx, gy = np.roll(d, -1, 1) - np.roll(d, 1, 1), np.roll(d, -1, 0) - np.roll(d, 1, 0); a = np.arctan2(blur(gy, 2), blur(gx, 2)); X, Y = np.meshgrid(np.arange(d.shape[1]), np.arange(d.shape[0])); s = -np.sin(a) * X + np.cos(a) * Y; l = np.clip(wd + .5 - np.abs(d - off), 0, 1); return l * ((s / pitch) % 1 < .62), l
def seat(L, k, y0, y1): q, n = L[k]; return np.exp(-((q[..., 1] - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** 2 * 1.4)
J_ = lambda F: (F['len'][0], F['len'][0] + F['len'][1], sum(F['len']))

scan = np.asarray(Image.open(f'{SRC}/src/garden_gloves_01/textures/garden_gloves_01_diff_1k.jpg').convert('RGB'), np.float32) / 255; snor = np.asarray(Image.open(f'{SRC}/src/garden_gloves_01/textures/garden_gloves_01_nor_gl_1k.jpg').convert('RGB'), np.float32) / 127.5 - 1; sarm = np.asarray(Image.open(f'{SRC}/src/garden_gloves_01/textures/garden_gloves_01_arm_1k.jpg').convert('RGB'), np.float32) / 255
def pick(a, uv): x = np.clip(uv[..., 0] * 1024 - .5, 0, 1022.99); y = np.clip(uv[..., 1] * 1024 - .5, 0, 1022.99); i, j = x.astype(int), y.astype(int); u, v = (x - i)[..., None], (y - j)[..., None]; return (a[j, i] * (1 - u) + a[j, i + 1] * u) * (1 - v) + (a[j + 1, i] * (1 - u) + a[j + 1, i + 1] * u) * v
PICS = {}
def out(name, c, h, nrm, ro, on, tint, k=80):
    """colour (alpha: how far it takes the glove's own colour) and relief (alpha: how rough)"""
    c, h = np.nan_to_num(c), np.nan_to_num(h); nrm = np.nan_to_num(nrm); ro = np.nan_to_num(ro); c = grow(np.clip(c, 0, 1), on); im = Image.fromarray((c * 255).astype(np.uint8)).quantize(k, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE).convert('RGB'); a = np.dstack([np.asarray(im), np.clip(grow(tint, on) * 255, 1, 255).astype(np.uint8)]); n = unit(nrm); b = np.dstack([(grow(n, on) * .5 + .5) * 255, np.clip(grow(ro, on), .02, 1) * 255]).astype(np.uint8); PICS[name] = (Image.fromarray(a), Image.fromarray(b))

def gloves():
    p, n, w, uv, on, L = bones_at('glove'); s = pick(scan, uv); lum = s @ np.array([.3, .5, .2]); knit = blur((s[..., 1] - s[..., 0] > .075).astype(np.float32), 2.2) > .5; back = n[..., 2] < 0
    y = p[..., 1]; knit = knit | (y < -.012) | ((y < .010) & (p[..., 0] < -.012) & ~back); d = np.where(on, dist(knit, 14), 14); lb = blur(lum, 7); det = np.clip((lum - lb) / np.maximum(.08, lb), -.6, .8); sn = pick(snor, uv); f1, f2 = fbm(p, 70, 1), fbm(p, 380, 2); big = fbm(p, 28, 5)
    tips = sum(sm(J_(F)[1] + F['len'][2] * .15, J_(F)[2] + .003, L[k][0][..., 1]) * np.clip(w[..., 1 + k * 3:4 + k * 3].sum(-1) * 1.5 - .2, 0, 1) for k, F in enumerate(FING + [THUMB])); fold = sum(np.exp(-((L[k][0][..., 1] - J_(F)[j]) / .0022) ** 2) * np.clip(w[..., 1 + k * 3:4 + k * 3].sum(-1) * 1.6 - .5, 0, 1) for k, F in enumerate(FING + [THUMB]) for j in (0, 1)) * (.35 + .65 * f1)
    grip = np.exp(-((y - .080) / .010) ** 2) * (n[..., 2] > .2) * (w[..., 0] + w[..., [1, 4, 7, 10]].sum(-1) * .6)
    # the knit: oatmeal wool, its loops from the scan, soiled where it meets the leather and at the wrist
    kc = hexc(0xbdb091) * (1 + det * .95)[..., None]; kc *= (.94 + .12 * f1)[..., None]; soil = np.clip(sm(11, 0, d) * .55 * (.5 + f1) + sm(-.015, -.05, y) * .35 + sm(.070, .084, y) * np.exp(-((y - .084) / .012) ** 2) * .30, 0, 1)[..., None]; kc = kc * (1 - soil) + hexc(0x463c2e) * (1 + det)[..., None] * soil
    # the leather: hide that has gone dark in the palm and pale on the edges it grips with
    hide = tri3(surface('brown_leather'), p, n, .10) @ np.array([.4, .4, .2]); hide = hide / hide[on].mean(); h2 = tri3(surface('fabric_leather_02'), p, n, .16) @ np.array([.4, .4, .2]); h2 = h2 / h2[on].mean(); le = hexc(0xa9783f) * (hide * .55 + h2 * .45)[..., None] ** 1.1; le *= (.90 + .2 * f1)[..., None]
    wear = np.clip(tips * .45 + grip * .8, 0, 1) * sm(.36, .62, f2 * .5 + f1 * .5); le = le * (1 - wear[..., None] * .5) + hexc(0xd0a672) * wear[..., None] * .5; dirt = np.clip(tips * .42 * sm(.30, .62, f1 * .6 + f2 * .4) + fold * .34 + np.exp(-((y - .020) / .016) ** 2) * (n[..., 2] > .2) * .22, 0, .88)[..., None]; le = le * (1 - dirt) + hexc(0x1d1611) * dirt
    # a second piece of hide sewn over the palm, and the seam to the knit
    q = np.minimum.reduce([p[..., 0] + .029, .024 - p[..., 0] - np.clip(.05 - y, 0, 1) * .35, y - .012, .070 - y + p[..., 0] * .12]) + (f1 - .5) * .002; patch = (q > 0) & (n[..., 2] > .35) & on & (w[..., 0] > .55); dp = dist(patch, 8); le = np.where(patch[..., None], le * np.array([.80, .77, .74]), le)
    c = np.where(knit[..., None], kc, le); st = np.where(knit, 0, 1)
    t1, l1 = stitch(-d, p, 4.0, .9, 7.5); t2, l2 = stitch(dp, p, 3.0, .8, 7.0); ln = np.maximum(l1 * ~knit, l2 * patch); th = np.maximum(t1 * ~knit, t2 * patch); hem = np.clip(1.6 - np.abs(d + .5), 0, 1); hem2 = np.clip(1.5 - np.abs(dp - .5), 0, 1) * (n[..., 2] > .3); c = c * (1 - .55 * np.maximum(hem, hem2)[..., None]); c = c * (1 - .35 * ln[..., None]); c = c * (1 - th[..., None] * .85) + hexc(0xb7a47e) * (.75 + .4 * f2)[..., None] * th[..., None] * .85
    h = np.where(knit, 0, .9) + (~knit) * (hide - 1) * .5 - fold * 1.1 * ~knit + patch * .8 - ln * .7 + th * 1.2; nr = tilt(blur(h, .8), .95); nr[..., :2] += sn[..., :2] * np.where(knit, 1.1, .35)[..., None]; ro = np.where(knit, .95, .60 - wear * .16 + dirt[..., 0] * .2); out('work', c, h, nr, ro, on, np.where(knit, .55, 0.0))
    # a glove all of hide
    c = np.ones(3) * .62 * (hide * .6 + h2 * .4)[..., None] ** .9 * (.92 + .16 * f1)[..., None]; c = c * (1 - dirt * .7) + .10 * dirt * .7; c = c + wear[..., None] * .10; bs = (np.abs(p[..., 0] - .0) > 9); sd = np.where(on, dist(n[..., 2] > -.12, 10), 10); t3, l3 = stitch(sd, p, 3.0, .8, 7.0); l3 = l3 * (y > -.02); t3 = t3 * (y > -.02); ribs = sum(np.exp(-((p[..., 0] - x - (y - .05) * a) / .0011) ** 2) for x, a in ((.015, .22), (0, .02), (-.015, -.2))) * back * sm(.012, .02, y) * sm(.078, .070, y); c = c * (1 - .4 * np.maximum(l3, ribs * .7)[..., None]) + t3[..., None] * .22; h = (hide - 1) * .5 - fold * 1.2 - l3 * .8 + t3 + ribs * 1.6; out('leather', c, h, tilt(blur(h, .8), .95), .5 + dirt[..., 0] * .25, on, np.ones_like(f1))
    # rubber: smooth, a cast grip on the palm side, chalky in the folds, grey dust at the tips
    gr = ((np.floor(p[..., 0] / .0034) + np.floor(y / .0034)) % 2 * .5 + .5) * (n[..., 2] > .45) * (y > .0); e = np.minimum(np.abs((p[..., 0] / .0034) % 1 - .5), np.abs((y / .0034) % 1 - .5)); gr = sm(.46, .34, np.maximum(np.abs((p[..., 0] / .0034) % 1 - .5), np.abs((y / .0034) % 1 - .5))) * (n[..., 2] > .45) * (y > .0); c = np.ones(3) * (.60 + .10 * (f1 - .5) + gr * .05)[..., None]; du = np.clip(tips * .5 * f1 + fold * .5, 0, .8)[..., None]; c = c * (1 - du * .45) + np.array([.55, .50, .43]) * du * .45; roll = np.exp(-((y + .012) / .003) ** 2) + np.exp(-((y + .030) / .003) ** 2); h = gr * .8 - fold * 1.6 + roll * 1.4; nr = tilt(blur(h, .9), 1.0); out('rubber', c, h, nr, .36 + du[..., 0] * .35 + (1 - gr) * .02, on, np.ones_like(f1) - du[..., 0] * .3)

def skin():
    p, n, w, uv, on, L = bones_at('bare'); y, x = p[..., 1], p[..., 0]; back, palm = sm(.05, -.35, n[..., 2]), sm(.0, .45, n[..., 2]); f1, f2, f3 = fbm(p, 60, 11), fbm(p, 260, 12), fbm(p, 1100, 13, 2); of = [np.clip(w[..., 1 + k * 3:4 + k * 3].sum(-1) * 1.6 - .4, 0, 1) for k in range(5)]
    c = np.ones(3) * np.array([1.0, .965, .945]); c = c * (.90 + .07 * (f1 - .5) + .09 * (f2 - .5) + .10 * (f3 - .5))[..., None]; red = palm * .30; h = (f3 - .5) * .5 + (f2 - .5) * .5
    nail = np.zeros_like(y); lun = np.zeros_like(y); tipw = np.zeros_like(y); rim = np.zeros_like(y); crease = np.zeros_like(y)
    for k, F in enumerate(FING + [THUMB]):
        q, m = L[k]; a, b, e = J_(F); lx, ly = q[..., 0], q[..., 1]; bk = sm(.15, -.35, m[..., 2]) * of[k]; pf = sm(-.1, .4, m[..., 2]) * of[k]; red = np.maximum(red, of[k] * sm(b + .004, e + .004, ly) * .55); red = np.maximum(red, bk * (np.exp(-((ly - a) / .006) ** 2) * .42 + np.exp(-((ly - b) / .004) ** 2) * .3 + np.exp(-(ly / .008) ** 2) * .3))
        for j, s in ((a, 1.0), (b, .75)):
            for o, g_ in ((-.0030, .5), (-.0010, 1), (.0013, .8), (.0033, .4)): crease += bk * np.exp(-((ly - j - o * s - lx * lx * 14 * np.sign(o)) / .00045) ** 2) * g_ * sm(.95, .15, np.abs(lx) / F['w']) * sm(.25, .7, f2)
            for o in (-.0006, .0010) if j == a else (0,): crease += pf * np.exp(-((ly - j - o) / .00055) ** 2) * .8 * sm(.2, .6, f2)
        crease += pf * np.exp(-((ly - .019) / .0006) ** 2) * .5 * sm(.2, .6, f2); h = h + bk * np.exp(-((ly - a) / .0055) ** 2 - (lx / .006) ** 2) * 2.2
        nw_, y0, y1 = F['w'] * .66, b + F['len'][2] * .52, e + F['w'] * .52; v = (ly - y0) / (y1 - y0); ww = nw_ * (1 - .10 * np.clip(v, 0, 1) ** 2); dx = np.abs(lx) / ww; base = 1 - np.sqrt(np.clip(1 - np.clip(dx, 0, 1) ** 2, 0, 1)); inside = np.minimum(np.minimum((1 - dx) * ww, ly - y0 - base * .0032), y1 - ly - (dx ** 2) * .0012); on_n = bk * (m[..., 2] < -.05); nail = np.maximum(nail, sm(0, .0005, inside) * on_n); rim = np.maximum(rim, np.exp(-(inside / .00042) ** 2) * on_n); lun = np.maximum(lun, sm(0, .0005, inside) * on_n * sm(.0036, .0022, ly - y0 + dx * dx * .002)); tipw = np.maximum(tipw, sm(0, .0005, inside) * on_n * sm(.0013, .0006, y1 - ly - dx * dx * .0012))
    # the back: tendons fan from the wrist to each knuckle; veins wander between them
    ten = np.zeros_like(y); vein = np.zeros_like(y)
    for k, F in enumerate(FING): xk = F['x'] * (.30 + .70 * np.clip(y / F['y'], 0, 1.1)); ten += np.exp(-((x - xk) / .0021) ** 2) * sm(.012, .035, y) * sm(.096, .082, y)
    wob = (fbm(p, 55, 21, 3) - .5) * .016
    for x0_, sl, a, b in ((.019, .02, .005, .078), (.004, -.03, -.02, .070), (-.014, -.10, -.02, .066), (.010, .34, .028, .060), (-.004, -.36, .022, .058)): vein += np.exp(-((x + wob - x0_ - (y - .03) * sl) / .0016) ** 2) * sm(a, a + .012, y) * sm(b, b - .014, y)
    ten, vein = np.clip(ten, 0, 1) * back * w[..., 0].clip(0, 1), np.clip(vein, 0, 1) * back * (w[..., 0] > .4)
    # the palm: its three lines, the heel, the web
    pl = np.zeros_like(y); wo2 = (fbm(p, 70, 22, 2) - .5) * .0035
    for (ax, ay), (bx, by), (cx_, cy_), g_ in (((.032, .062), (.004, .058), (.003, .010), 1.0), ((.030, .064), (.006, .054), (-.024, .042), .8), ((-.034, .058), (-.006, .060), (.012, .078), .9)):
        d = np.full(y.shape, 9.0)
        for q in np.linspace(0, 1, 40): d = np.minimum(d, np.hypot(x + wo2 - (ax * (1 - q) ** 2 + 2 * bx * q * (1 - q) + cx_ * q * q), y + wo2 - (ay * (1 - q) ** 2 + 2 * by * q * (1 - q) + cy_ * q * q)) / (.35 + .65 * math.sin(math.pi * min(1, q * .9 + .08))))
        pl += np.exp(-(d / .00075) ** 2) * g_
    pl = np.clip(pl, 0, 1) * palm * (w[..., 0] + w[..., 13]).clip(0, 1); crease = np.clip(crease, 0, 1.2)
    c = c * (1 - red[..., None] * np.array([.02, .20, .20])); c = c * (1 - vein[..., None] * np.array([.10, .05, .01])) * (1 + ten[..., None] * .06); c = c * (1 - np.clip(crease * .13 + pl * .16, 0, .24)[..., None] * np.array([.7, 1, 1])); grime = np.clip(crease * .12 + palm * .10 * f2, 0, .5)[..., None]; c = c * (1 - grime) + np.array([.34, .28, .22]) * grime
    nc = np.array([1.03, .93, .90]) * (.95 + .08 * f2)[..., None]; c = np.where(nail[..., None] > .5, nc, c); c = c + (lun * .06)[..., None]; c = np.where(tipw[..., None] > .5, np.array([.97, .93, .84]), c); c = c * (1 - rim[..., None] * np.array([.12, .18, .19])); h = gauss(h + ten * 1.9 + vein * 1.0, 1.6) - crease * .34 - pl * .5 + nail * .9 - rim * .5
    out('bare', c / 1.12, h, tilt(blur(h, .9), .85), np.where(nail > .5, .28, .58 - red * .10), on, np.ones_like(y), 110)

def sleeve():
    """round (u) and along (v, elbow to wrist): radius from its cloth, its folds and its gathered hem"""
    H, W = 768, 768; u, v = np.meshgrid((np.arange(W) + .5) / W, (np.arange(H) + .5) / H); th = u * 2 * np.pi; y = -.055 + v * .335; r = np.random.default_rng(5)
    rx = np.interp(y, [-.06, 0, .06, .14, .20, .236, .243, .262, .272, .280], [.058, .060, .056, .050, .046, .0445, .0385, .0385, .0440, .0445]); rz = np.interp(y, [-.06, 0, .06, .14, .20, .236, .243, .262, .272, .280], [.055, .057, .051, .045, .041, .0395, .0335, .0335, .0385, .039]); h = np.zeros_like(y); ao = np.ones_like(y)
    wr = lambda a: (a + np.pi) % (2 * np.pi) - np.pi
    F = [(r.uniform(-.05, .235), r.uniform(0, 2 * np.pi), r.uniform(.6, 1.9), r.normal(0, .020), r.uniform(.0026, .0058), r.uniform(.0045, .0105)) for _ in range(20)] + [(q, r.uniform(0, 6.28), r.uniform(1.2, 2.6), r.normal(0, .010), r.uniform(.003, .0055), r.uniform(.004, .0075)) for q in (.232, .224, .213, .200, .186, .168, .010, -.006, .026)]
    for yc, tc, wd, tl, am, sz in F: d = wr(th - tc); q = (y - yc - tl * np.sin(d) - .008 * (d / 2.0) ** 2) / sz; e = np.exp(-(d / wd) ** 2 * 1.6); b = np.where(q > 0, np.exp(-(q / 1.5) ** 2), np.exp(-(q / .62) ** 2)); val = np.exp(-((q + 1.25) / .55) ** 2); h += am * e * b - am * .55 * e * val; ao *= 1 - .55 * e * val
    pl = (np.exp(-((y - .241) / .010) ** 2) + np.exp(-((y - .265) / .008) ** 2)) ; ga = np.sin(th * 26 + 2 * np.sin(th * 3 + 1)) * .5 + np.sin(th * 41 + 1.3) * .3; band = sm(.241, .244, y) * sm(.263, .260, y); h += pl * ga * .0011 * (1 - band); h += band * (.0008 + np.abs(((y - .243) / .0042) % 1 - .5) * .0014 * -1); ao *= 1 - .45 * np.exp(-((y - .2425) / .0022) ** 2) - .45 * np.exp(-((y - .2625) / .0018) ** 2)
    seam = wr(th - 4.6) * .048; tape = sm(.0098, .0092, np.abs(seam)); h += tape * .0007; hem = np.exp(-((y - .2775) / .0016) ** 2); h += hem * .0013; pos = np.stack([np.cos(th) * (rx + h), y, np.sin(th) * (rz + h)], 2); f = lambda k: np.stack([np.cos(th), y * 20, np.sin(th)], 2) * k; f1, f2, f3 = fbm(f(1.0), 1.6, 41), fbm(f(1.0), 9, 42), fbm(f(1), 46, 43, 2)
    hb = h - gauss(h, 9); ridge = np.clip(hb / .0014, 0, 1); val = np.clip(-hb / .0012, 0, 1); g_ = (.62 + .05 * (f1 - .5) + .05 * (f3 - .5)) * (1 + ridge * .10); c = np.ones(3) * g_[..., None]; c *= (ao ** .42 * (1 - val * .08))[..., None]; dirt = np.clip(val * .10 * (.4 + f2) + sm(.225, .28, y) * .22 * (.4 + f2 * .8) + ridge * .05 * f3, 0, .30)[..., None]; c = c * (1 - dirt) + np.array([.23, .19, .14]) * dirt; edge = np.exp(-((np.abs(seam) - .0095) / .0006) ** 2); c *= (1 - edge * .35)[..., None]; bandc = band[..., None]; c = c * (1 - bandc * .72) + np.array([.10, .10, .10]) * bandc * .72
    gu, gv = np.roll(pos, -1, 1) - np.roll(pos, 1, 1), np.gradient(pos, axis=0); hi = unit(np.cross(gv, gu)); hi = hi * np.sign((hi * np.stack([np.cos(th), 0 * y, np.sin(th)], 2)).sum(-1, keepdims=True)); NV, NU = 56, 40; ii = np.round(np.linspace(0, H - 1, NV + 1)).astype(int); jj = np.round(np.arange(NU + 1) / NU * W).astype(int) % W; lowp = np.stack([gauss(pos[..., k], 5) if k == 1 else gaussw(pos[..., k], 5) for k in range(3)], 2); vp = lowp[ii][:, jj].reshape(-1, 3); uvs = np.stack(np.meshgrid(np.arange(NU + 1) / NU, (ii + .5) / H), 2).reshape(-1, 2); a = (np.arange(NV)[:, None] * (NU + 1) + np.arange(NU)).reshape(-1); T = np.concatenate([np.stack([a, a + NU + 1, a + 1], 1), np.stack([a + 1, a + NU + 1, a + NU + 2], 1)])
    ln = np.zeros((len(vp), 3)); q = vp[T]; fn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); [np.add.at(ln, T[:, k], fn) for k in range(3)]; ln = ln.reshape(NV + 1, NU + 1, 3); s = ln[:, 0] + ln[:, -1]; ln[:, 0] = ln[:, -1] = s; ln = unit(ln); flip = (ln * vp.reshape(ln.shape) * [1, 0, 1]).sum() < 0
    if flip: ln = -ln; T = T[:, ::-1]
    # the fine folds as relief over the coarse tube
    lu, lv = np.roll(lowp, -1, 1) - np.roll(lowp, 1, 1), np.gradient(lowp, axis=0); nz = unit(np.cross(lv, lu)); nz *= np.sign((nz * np.stack([np.cos(th), 0 * y, np.sin(th)], 2)).sum(-1, keepdims=True)); tx = unit(lu); ty = -unit(lv); hi2 = unit(hi + (f3 - .5)[..., None] * 0); nr = np.stack([(hi2 * tx).sum(-1), (hi2 * ty).sum(-1), (hi2 * nz).sum(-1)], 2); on = np.ones((H, W), bool); ro = np.clip(.40 + dirt[..., 0] * .5 + (f3 - .5) * .1 + band * .3, .2, 1); out('sleeve', c, h, nr, ro, on, 1 - np.clip(band * .8 + dirt[..., 0] * .5, 0, 1)); return vp.astype(np.float32), ln.reshape(-1, 3).astype(np.float32), uvs.astype(np.float32), T
def gaussw(q, r): n = int(r * 3) + 1; k = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * r * r)); k /= k.sum(); q = np.apply_along_axis(lambda m: np.convolve(np.pad(m, n, 'edge'), k, 'valid'), 0, q); return np.apply_along_axis(lambda m: np.convolve(np.pad(m, n, 'wrap'), k, 'valid'), 1, q)
def forearm():
    H, W, NV, NU = 384, 512, 30, 28; u, v = np.meshgrid((np.arange(W) + .5) / W, (np.arange(H) + .5) / H); th = u * 2 * np.pi; at = lambda th, y: np.stack([np.cos(th) * np.interp(y, [-.07, 0, .06, .13, .19, .225, .235], [.046, .0475, .0465, .0405, .0335, .0305, .0302]), y, np.sin(th) * np.interp(y, [-.07, 0, .06, .13, .19, .225, .235], [.044, .0455, .043, .036, .0262, .0215, .0212]) + np.interp(y, [0, .08, .2], [.002, .003, .0005])], -1); y = -.06 + v * .290; f = lambda k: np.stack([np.cos(th), y * 20, np.sin(th)], 2) * k; f1, f2, f3 = fbm(f(1.0), 1.6, 61), fbm(f(1), 7, 62), fbm(f(1), 34, 63, 2); back = np.clip(-np.sin(th), 0, 1); wob = (f2 - .5) * .5
    vein = sum(np.exp(-(((th + wob - a - y * s + np.pi) % (2 * np.pi) - np.pi) / .055) ** 2) for a, s in ((1.2, 2.0), (2.1, -2.4), (4.4, 2.6), (5.3, -1.6))) * .8; c = np.ones(3) * np.array([1.0, .965, .945]) * (.90 + .07 * (f1 - .5) + .09 * (f2 - .5) + .10 * (f3 - .5))[..., None]; c *= 1 - vein[..., None] * np.array([.08, .035, .0]); h = gauss(vein * .55 + (f3 - .5) * .6, 1.4); on = np.ones((H, W), bool); out('arm', c / 1.12, h, tilt(h, .85), .58 + 0 * y, on, np.ones_like(y), 80)
    T_, Y_ = np.meshgrid(np.arange(NU + 1) / NU * 2 * np.pi, -.06 + (np.arange(NV + 1)) / NV * .290); p = at(T_, Y_); e = 1e-3; n = unit(np.cross(at(T_, Y_ + e) - p, at(T_ + e, Y_) - p)); n *= np.sign((n * [1, 0, 1] * p).sum(-1, keepdims=True)); a = (np.arange(NV)[:, None] * (NU + 1) + np.arange(NU)).reshape(-1); T = np.concatenate([np.stack([a, a + NU + 1, a + 1], 1), np.stack([a + 1, a + NU + 1, a + NU + 2], 1)]); q = p.reshape(-1, 3)[T]; T = T if (np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * n.reshape(-1, 3)[T[:, 0]]).sum() > 0 else T[:, ::-1]; return p.reshape(-1, 3), n.reshape(-1, 3), np.stack([T_ / (2 * np.pi), (Y_ + .06) / .290], -1).reshape(-1, 2), T
gloves(); skin(); sl = sleeve(); ar = forearm()
# ------------------------------------------------------------------ the pack
J_o, Bf = dict(fan=REST['fan'], thumb=REST['thumb'], meshes={}, pics={}), b''
def add(d):
    global Bf; o = len(Bf); Bf += d + b'\0' * (-len(d) % 4); return [o, len(d)]
used, t2 = np.unique(tri, return_inverse=True); t2 = t2.reshape(-1).astype('<u2'); top4 = np.argsort(-wt, 1)[:, :4]; tw = np.take_along_axis(wt, top4, 1); tw /= tw.sum(1, keepdims=True); si, sw = top4[wi][used].astype('u1'), np.round(tw[wi][used] * 255).astype(int); sw[:, 0] += 255 - sw.sum(1); uvn = (nu / [TW, TH])[used].astype('<f4')
for k in ('glove', 'bare'): J_o['meshes'][k] = dict(n=len(used), t=len(t2), p=add(V[k][wi][used].astype('<f4').tobytes()), q=add(N[k][wi][used].astype('<f4').tobytes()), u=add(uvn.tobytes()), i=add(t2.tobytes()), si=add(si.tobytes()), sw=add(sw.astype('u1').tobytes()))
for k, m in (('sleeve', sl), ('arm', ar)): J_o['meshes'][k] = dict(n=len(m[0]), t=m[3].size, p=add(m[0].astype('<f4').tobytes()), q=add(m[1].astype('<f4').tobytes()), u=add(m[2].astype('<f4').tobytes()), i=add(m[3].reshape(-1).astype('<u2').tobytes()))
for k, (a, b) in PICS.items():
    fs = []
    for im in (a, b): f = io.BytesIO(); im.save(f, 'WEBP', lossless=True, quality=60, exact=True) if im is a else im.save(f, 'WEBP', quality=88, exact=True, alpha_quality=80); fs.append(f.getvalue())
    J_o['pics'][k] = dict(c=add(fs[0]), n=add(fs[1])); a.convert('RGB').save(f'{OUT}/../../../../r47b/hand_{k}.png') if os.path.isdir(f'{OUT}/../../../../r47b') else None; print(k, a.size, len(fs[0]) // 1024, len(fs[1]) // 1024, 'KB')
j = json.dumps(J_o, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f'{OUT}/hands.bin', 'wb').write(struct.pack('<II', 0x444E4148, len(j)) + j + Bf); print('HANDS', (len(j) + len(Bf)) // 1024, 'KB')
