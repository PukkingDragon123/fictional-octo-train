"""
THE ICON CAMERA (round 44): the light, the camera and the pixel pass that turn a small model into 2D sprites at their true
size (./icons.py, ./keys.py): Cycles at R_ px, an area average down to s, one small palette, hard edges, an outline, a rim.
Import it after reset() and uikit.LIT[0] = True.
"""
import os
from uikit import *
import blkit as _bk
sc = bpy.context.scene; sc.cycles.samples = 14; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.62, 0.68, 0.72, 1); bg.inputs[1].default_value = 0.75
def lamp_(d, e, c, s): l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.color = c; l.angle = s; o = link(bpy.data.objects.new('l', l)); o.rotation_euler = (-Vector((d[0], -d[2], d[1]))).to_track_quat('-Z', 'Y').to_euler(); return o
lamps = [lamp_((-0.55, 0.75, 0.62), 4.2, (1, 0.93, 0.80), 0.25), lamp_((0.8, 0.1, 0.4), 0.9, (0.62, 0.76, 1), 0.5), lamp_((0.5, 0.7, -0.8), 2.4, (1, 0.85, 0.6), 0.3)]
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); cam.data.type = 'ORTHO'; cam.data.clip_end = 500; sc.camera = cam; EL = 0.16
cam.location = V(0, math.sin(EL) * 160, math.cos(EL) * 160); cam.rotation_euler = (math.pi / 2 - EL, 0, 0)
R_ = 288; sc.render.resolution_x = sc.render.resolution_y = R_
tmp = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'ico_%d.png' % os.getpid()); sc.render.filepath = tmp; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
from PIL import Image
def shoot(el=EL):
    cam.location = V(0, math.sin(el) * 160, math.cos(el) * 160); cam.rotation_euler = (math.pi / 2 - el, 0, 0)
    bpy.ops.render.render(write_still=True); return np.asarray(Image.open(tmp).convert('RGBA'), np.float32) / 255

def down(a, s):
    """area average to s x s (alpha weighted)"""
    yy = np.linspace(0, R_, s + 1); out = np.zeros((s, s, 4), np.float32); P_ = a.copy(); P_[..., :3] *= a[..., 3:]
    I0 = np.zeros((R_ + 1, R_ + 1, 4), np.float64); I0[1:, 1:] = P_.cumsum(0).cumsum(1); g = np.round(yy).astype(int); D = I0[g][:, g]; blk = D[1:, 1:] - D[:-1, 1:] - D[1:, :-1] + D[:-1, :-1]; n = np.outer(np.diff(g), np.diff(g))[..., None]
    al = blk[..., 3:] / n; out[..., :3] = blk[..., :3] / np.maximum(1e-6, blk[..., 3:]); out[..., 3] = al[..., 0]; return out
def pixel(frames, s, colors):
    """frames of one icon at one size"""
    return pixel_at([down(f, s) for f in frames], colors)
def pixel_at(frames, colors):
    """frames already at their size: one palette, hard alpha, a sharpened, contrasty picture, outline and rim"""
    F = np.stack(frames); s = F.shape[1]; al = F[..., 3] > 0.46; rgb = F[..., :3]
    L = rgb.mean(-1, keepdims=True); bl_ = np.stack([np.stack([_bk._blur(f[..., c], a, 1) for c in range(3)], -1) for f, a in zip(rgb, al)]); rgb = np.clip(rgb + (rgb - bl_) * 0.75, 0, 1)
    rgb = np.clip((rgb - 0.5) * 1.12 + 0.52, 0, 1); g = rgb.mean(-1, keepdims=True); rgb = np.clip(g + (rgb - g) * 1.22, 0, 1)
    X = rgb[al]; sub = X[np.random.RandomState(3).choice(len(X), min(9000, len(X)), replace=False)] * [0.9, 1.15, 0.8]; C_ = _bk._kmeans(sub, min(colors, len(sub))); lab = np.concatenate([np.argmin((((X[i:i + 20000] * [0.9, 1.15, 0.8])[:, None] - C_[None]) ** 2).sum(-1), 1) for i in range(0, len(X), 20000)]); q = np.zeros_like(rgb); q[al] = (C_ / [0.9, 1.15, 0.8])[lab]
    out = np.zeros((len(frames), s + 4, F.shape[2] + 4, 4), np.float32); out[:, 2:-2, 2:-2, :3] = q; out[:, 2:-2, 2:-2, 3] = al
    A = out[..., 3] > 0.5; up = np.roll(A, 1, 1); lf = np.roll(A, 1, 2); dn = np.roll(A, -1, 1); rt = np.roll(A, -1, 2)
    rim = A & ~(up & lf); shd = A & ~(dn & rt) & ~rim
    if s >= 32: out[rim, :3] = np.clip(out[rim, :3] * 1.18 + 0.10, 0, 1); out[shd, :3] *= 0.74
    ol = ~A & (up | lf | dn | rt); out[ol] = (0.07, 0.05, 0.03, 1); return out
