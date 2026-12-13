"""Hand-held guns (items pistol, flare_gun, nail_gun), lying on their right sides: the side profile in the floor plane
(the muzzle toward +x, the grip down toward -z), their width up in y. Moulded polymer, blued and worn steel, rubber
overmould, printed and engraved markings, grime in the grip."""
from fam_blunt import *
from ikit import _sring


def side(name, outline, th, y0=0.0, bevel=0.002, segs=2):
    """a part cut from its side profile [(x, z)...] (counter-clockwise), th wide (y), from y0"""
    ob = extrude(name, outline, th, bevel=bevel, segs=segs)
    xform(ob, T(0, y0, 0))
    return ob


def build_pistol(key, frame=0x8a7a5a, slide=0x2a2c30):
    setup(globals())
    W = 0.028
    sl = slab('slide', 0.0925, 0.0155, 0.0235, r=0.0026, sq=14, cx=-0.0025, cz=0.0175, y0=(W - 0.0235) / 2, n=64, caps=(0.5,), br=3, step=0.01)
    art = canvas(128, 512, 0x000000, 0.0)
    for k in range(9): rect(art, 0.035 + k * 0.016, 0.12, 0.043 + k * 0.016, 0.88, 0x101012)
    rect(art, 0.52, 0.05, 0.72, 0.55, 0x0e0e10)
    rect(art, 0.535, 0.09, 0.705, 0.46, 0x6a6458)
    print_rows(art, 0.78, 0.55, 0.95, 0.7, 0xc8c8c0, 1, 3, 0.6)
    img = decal_image(key + '_slide', art)
    decal_uv_fn(sl, lambda p, n: ((p[0] + 0.095) / 0.185, (0.0331 - p[2]) / 0.0312) if n[1] > 0.7 else None)
    shade(sl, sharp=math.radians(45))
    def scol(g, n):
        c = steelc(g, n, slide, 0x4a4e54, 1)
        mz = (np.hypot(g[:, 1] - W / 2, g[:, 2] - 0.019) < 0.0055) & (n[:, 0] > 0.7)
        return np.where(mz[:, None], C(0x060606, len(g)), mixc(c, 0x8a929a, smooth(0.55, 0.8, nz(g, 600, 2)) * 0.25))
    paint(sl, scol, edge=0xa8b0b8)
    give(sl, M_('ps_slide', 'steel', img, grain=(900, 0.05), wear=(0.515, 0.57, 0.9)))
    fr_out = [(0.086, 0.0015), (0.086, -0.006), (0.078, -0.013), (-0.012, -0.013), (-0.02, -0.006), (-0.05, -0.009), (-0.058, -0.016), (-0.073, -0.104),
              (-0.081, -0.112), (-0.1, -0.112), (-0.106, -0.104), (-0.112, -0.02), (-0.103, -0.006), (-0.097, 0.0015)]
    fr = side('frame', fr_out, W, 0.0, bevel=0.004, segs=2)
    dense(fr, 0.006)
    gart = canvas(256, 128, 0x000000, 0.0)
    shape(gart, lambda u, v: ((np.sin(u * 300) * np.sin(v * 600) > 0.2) & (v > 0.18) & (v < 0.92)).astype(float) * 0.6, 0x3a3428)
    rect(gart, 0.1, 0.0, 0.9, 0.06, 0x4a4234)
    gimg = decal_image(key + '_grip', gart)
    decal_uv_fn(fr, lambda p, n: ((p[0] + 0.115) / 0.06, (-p[2] - 0.0) / 0.115) if (n[1] > 0.7 and p[0] < -0.055) else None)
    shade(fr, sharp=math.radians(45))
    paint(fr, lambda g, n: grime(lit(tint(frame, g, 300, 0.1, 3), n, 0.72, 0.4), g * [1, 1, 1] + [0, 0, 0], -0.11, -0.06, 0.25, 4), edge=0xb8a888)
    give(fr, M_('ps_frame', 'plastic', gimg, grain=(700, 0.06), wear=(0.52, 0.6, 0.4)))
    tg = loop_ring('guard', -0.033, -0.024, 0.022, 0.0135, 0.0032, 0.0045, n=28, m=8, y=W / 2, sq=3.0)
    tr = side('trigger', [(-0.04, -0.012), (-0.034, -0.012), (-0.035, -0.022), (-0.04, -0.031), (-0.044, -0.03), (-0.041, -0.022)], 0.006, W / 2 - 0.003, bevel=0.001, segs=1)
    mag = slab('magbase', 0.016, 0.004, 0.026, r=0.002, sq=6, cx=-0.091, cz=-0.114, y0=0.001, n=24, caps=(0.5,), br=2)
    xform(mag, M(T(-0.091, 0, -0.114), RY(math.radians(-14)), T(0.091, 0, 0.114)))
    sights = [slab('fs', 0.003, 0.002, 0.006, r=0.0008, sq=6, cx=0.082, cz=0.034, y0=W / 2 - 0.003, n=16, caps=(0.5,), br=2),
              slab('rs', 0.005, 0.0025, 0.012, r=0.001, sq=6, cx=-0.085, cz=0.0345, y0=W / 2 - 0.006, n=16, caps=(0.5,), br=2)]
    lev = slab('lever', 0.006, 0.0025, 0.0016, r=0.0006, sq=6, cx=0.004, cz=-0.003, y0=W + 0.0002, n=16, caps=(0.5,), br=2)
    sm = join([tg, tr, mag, lev] + sights, 'small')
    shade(sm)
    paint(sm, lambda g, n: np.where((g[:, 2] > 0.03)[:, None], mixc(steelc(g, n, 0x2a2c30, 0x4a4e54, 5), 0xe8e4d8, (np.abs(g[:, 0] - 0.082) < 0.0012) * (n[:, 1] > 0.5)), lit(tint(frame, g, 300, 0.1, 6), n, 0.72, 0.4)), edge=0xb8a888)
    give(sm, M_PLASTIC)
    finish_item([sl, fr, sm], key, 384, 160)


def build_flare_gun(key, body=0xe8601c):
    setup(globals())
    W = 0.034
    br = rod('barrel', np.linspace(-0.03, 0.14, 24), lambda x: 0.0175 + 0.0018 * smooth(0.125, 0.135, x) - 0.0004 * (np.sin(x * 400) > 0.9), 28, cy=lambda x: W / 2, cz=lambda x: 0.006)
    shade(br)
    def bc(g, n):
        c = lit(tint(body, g, 300, 0.1, 1), n, 0.72, 0.4)
        mz = (g[:, 0] > 0.139) & (np.hypot(g[:, 1] - W / 2, g[:, 2] - 0.006) < 0.0135)
        c = np.where(mz[:, None], C(0x141210, len(g)), c)
        return mixc(c, 0xf0ece0, (np.abs(g[:, 0] - 0.05) < 0.02) * (g[:, 1] > W * 0.8) * (np.abs(g[:, 2] - 0.006) < 0.006) * 0.8)
    paint(br, bc, edge=0xf0a070)
    give(br, M_PLASTIC)
    out = [(-0.02, 0.022), (-0.045, 0.024), (-0.062, 0.014), (-0.07, -0.004), (-0.088, -0.07), (-0.094, -0.09), (-0.088, -0.098), (-0.06, -0.098), (-0.054, -0.088),
           (-0.048, -0.03), (-0.03, -0.012), (0.04, -0.012), (0.04, -0.004), (-0.02, -0.002)]
    fr = side('frame', out, W - 0.004, 0.002, bevel=0.005, segs=2)
    dense(fr, 0.007)
    shade(fr, sharp=math.radians(45))
    paint(fr, lambda g, n: grime(mixc(lit(tint(body, g, 300, 0.1, 2), n, 0.72, 0.4), 0x8a3a10, smooth(0.0, 0.8, np.sin(g[:, 0] * 500) * np.sin(g[:, 2] * 500)) * (g[:, 0] < -0.06) * (g[:, 2] < -0.02) * 0.4), g * [1, 1, 1], -0.09, -0.05, 0.2, 3), edge=0xf0a070)
    give(fr, M_PLASTIC)
    tg = loop_ring('guard', -0.016, -0.03, 0.026, 0.018, 0.004, 0.006, n=28, m=8, y=W / 2, sq=3.0)
    tr = side('trigger', [(-0.022, -0.012), (-0.015, -0.012), (-0.016, -0.024), (-0.022, -0.036), (-0.027, -0.034), (-0.023, -0.024)], 0.007, W / 2 - 0.0035, bevel=0.001, segs=1)
    hm = side('hammer', [(-0.05, 0.016), (-0.058, 0.03), (-0.068, 0.034), (-0.07, 0.03), (-0.062, 0.022), (-0.058, 0.012)], 0.008, W / 2 - 0.004, bevel=0.0012, segs=1)
    lt = slab('latch', 0.008, 0.004, 0.003, r=0.001, sq=6, cx=-0.035, cz=0.02, y0=W - 0.001, n=16, caps=(0.5,), br=2)
    sm = join([tg, tr, hm, lt], 'small')
    shade(sm)
    paint(sm, lambda g, n: np.where(((g[:, 0] < -0.045) & (g[:, 2] > 0.01))[:, None], steelc(g, n, 0x3a3c40, 0x6a6e74, 4), lit(tint(body, g, 300, 0.1, 5), n, 0.7, 0.45)), edge=0xc0c8d0)
    give(sm, M_PLASTIC)
    finish_item([br, fr, sm], key, 384, 160)


def build_nail_gun(key, body=0xd8481c, dark=0x202022):
    setup(globals())
    W = 0.072
    cyl_ = rod('motor', np.linspace(-0.07, 0.11, 30), lambda x: 0.036 - 0.004 * smooth(0.09, 0.11, x) - 0.003 * smooth(-0.055, -0.07, x), 28, cy=lambda x: W / 2, cz=lambda x: 0.07)
    displace(cyl_, lambda g, n: -0.0012 * ((np.abs(((g[:, 0] + 0.06) / 0.008) % 1.0 - 0.5) < 0.18) & (g[:, 0] < -0.02)))
    shade(cyl_)
    paint(cyl_, lambda g, n: np.where((g[:, 0] < -0.02)[:, None], lit(tint(dark, g, 300, 0.1, 1), n, 0.68, 0.5), mixc(lit(tint(body, g, 250, 0.1, 2), n, 0.72, 0.4), 0x1a1a1a, smooth(0.55, 0.8, nz(g, 120, 3)) * 0.25)), edge=0xf0a070)
    give(cyl_, M_PLASTIC)
    nose = side('nose', [(0.1, 0.05), (0.128, 0.046), (0.136, 0.0), (0.138, -0.06), (0.132, -0.068), (0.118, -0.068), (0.114, -0.04), (0.1, 0.0)], 0.03, W / 2 - 0.015, bevel=0.003)
    dense(nose, 0.008)
    shade(nose, sharp=math.radians(45))
    paint(nose, lambda g, n: rust(steelc(g, n, 0x5a6068, 0x9aa2aa, 4), g, 0.25, 5), edge=0xd0d8de)
    give(nose, M_STEEL)
    hp = [(-0.05, 0.06, ), (-0.075, 0.04), (-0.095, 0.0), (-0.105, -0.03)]
    hd = sweep('handle', [(x, W / 2, z) for x, z in [(-0.04, 0.062), (-0.068, 0.045), (-0.09, 0.012), (-0.104, -0.022), (-0.112, -0.04)]], lambda t: ellipse(0.016, 0.0155, 16, sq=2.6), n=24, up=(0, 1, 0))
    shade(hd)
    paint(hd, lambda g, n: grime(lit(tint(dark, g, 500, 0.2, 6), n, 0.68, 0.5), g * [-1, 1, 1], 0.1, 0.06, 0.3, 7), edge=0x6a6a6e)
    give(hd, M_RUBBER)
    bat = slab('battery', 0.05, 0.022, 0.06, r=0.005, sq=5, cx=-0.122, cz=-0.06, y0=W / 2 - 0.03, n=36, caps=(0.5,), br=3, step=0.02)
    xform(bat, M(T(-0.122, 0, -0.06), RY(math.radians(10)), T(0.122, 0, 0.06)))
    shade(bat)
    paint(bat, lambda g, n: np.where((g[:, 2] > -0.045)[:, None], lit(tint(dark, g, 300, 0.1, 8), n), mixc(lit(tint(body, g, 300, 0.1, 9), n, 0.72, 0.4), 0xe8e4d8, ((np.abs(g[:, 0] + 0.11) < 0.012) & (n[:, 1] > 0.6) & (np.abs(g[:, 2] + 0.07) < 0.008)) * 0.9)), edge=0x8a8a8a)
    give(bat, M_PLASTIC)
    # the magazine: a steel channel from the nose back under the grip, the strip of nail heads along its top edge
    ma = slab('mag', 0.105, 0.012, 0.024, r=0.002, sq=10, cx=0.0, cz=0.0, y0=0.0, n=48, caps=(0.5,), br=2, step=0.01)
    xform(ma, M(T(0.03, W / 2 - 0.012, -0.075), RY(math.radians(12))))
    shade(ma)
    paint(ma, lambda g, n: mixc(steelc(g, n, 0x6a727a, 0xa8b0b8, 10), dark, (n[:, 1] > 0.7) * smooth(0.004, 0.0, np.abs(g[:, 2] - (-0.075 - (g[:, 0] - 0.03) * math.tan(math.radians(12)))) - 0.003) * 0.5), edge=0xd8dee2)
    give(ma, M_STEEL)
    tg = loop_ring('guard', -0.06, 0.02, 0.02, 0.016, 0.0035, 0.005, n=24, m=8, y=W / 2, sq=3.0)
    tr = side('trigger', [(-0.05, 0.034), (-0.044, 0.034), (-0.046, 0.022), (-0.052, 0.012), (-0.056, 0.014), (-0.052, 0.024)], 0.008, W / 2 - 0.004, bevel=0.001, segs=1)
    tip = side('tip', [(0.13, -0.066), (0.142, -0.066), (0.144, -0.082), (0.136, -0.086), (0.128, -0.082)], 0.02, W / 2 - 0.01, bevel=0.002, segs=1)
    sm = join([tg, tr, tip], 'small')
    shade(sm)
    paint(sm, lambda g, n: np.where((g[:, 2] < -0.06)[:, None], steelc(g, n, 0x8a929a, 0xc8d0d6, 11), lit(tint(dark, g, 300, 0.1, 12), n, 0.68, 0.5)), edge=0xc0c8d0)
    give(sm, M_PLASTIC)
    finish_item([cyl_, nose, hd, bat, ma, sm], key, 512, 192)
