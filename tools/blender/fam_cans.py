"""Pressed and drawn metal cans (items spray_paint, soda_can, fire_extinguisher).
aerosol: a spray-paint can standing: a seamed steel body with a domed top and a rolled foot, the printed
  wrap (a bold colour field, a swatch band, small print), the cap with paint run down it, scuffs to bare metal.
soda: a 330 ml drink can standing: drawn aluminium, the necked rim, the ring pull, a two-colour print
  with a white wave, dents and scuffs.
extinguisher: a 2 kg extinguisher standing: a red enamel cylinder, the brass valve head with its squeeze lever,
  the pressure gauge, the pin and tamper tag, the black hose down the side to its nozzle, the white label."""
from ikit import *


def build_aerosol(key, col=0xd0302a, cap=0xd0302a, field=0x1c1c1e):
    reset(24)
    imats(globals())
    R = 0.0325
    prof = [(0.0, -0.093), (0.012, -0.0928), (0.026, -0.0905), (0.0305, -0.093), (R, -0.0905), (R + 0.0004, -0.088), (R, -0.085), (R, 0.06),
            (R + 0.0004, 0.0625), (R, 0.065), (0.029, 0.07), (0.021, 0.078), (0.0135, 0.081), (0.0128, 0.083), (0.0, 0.083)]
    can = turned('can', prof, 40)
    dense(can, 0.008)
    displace(can, lambda g, n: -0.0018 * np.exp(-(((g[:, 0] + 0.03) / 0.012) ** 2 + ((g[:, 1] - 0.02) / 0.012) ** 2)) * (g[:, 1] > 0))
    shade(can)
    art = canvas(256, 512, field)
    rect(art, 0.0, 0.0, 1.0, 0.12, col); rect(art, 0.0, 0.88, 1.0, 1.0, col)
    shape(art, lambda u, v: (((u - 0.3) ** 2 * 4 + (v - 0.5) ** 2) < 0.06).astype(float), col)
    shape(art, lambda u, v: ((((u - 0.3) ** 2 * 4 + (v - 0.5) ** 2) < 0.06) & ((u - 0.3) * 2 + (v - 0.5) > 0.12)).astype(float), 0xf0ece0)
    for k in range(5): rect(art, 0.58 + k * 0.07, 0.3, 0.63 + k * 0.07, 0.42, [col, 0xf0ece0, 0x2a2a2a, 0xe8c020, 0x3a6ac8][k])
    print_rows(art, 0.58, 0.52, 0.94, 0.72, 0xd8d4c8, 3, 41)
    grunge(art, 0.1, 42)
    img = decal_image(key + '_wrap', art)
    decal_uv_fn(can, lambda p, n: (((math.atan2(p[2], p[1]) / (2 * math.pi)) % 1.0, 1 - (p[0] + 0.083) / 0.141) if (-0.083 < p[0] < 0.058 and abs(n[0]) < 0.5) else None))
    paint(can, lambda g, n: hexmix(0x8a9298, 0xb0b8bc, smooth(-0.5, 0.5, nz(g, 600, 43))), edge=0xc8d0d4)
    give(can, material(key + '_can', grain=(800, 0.05), ao=(0.003, 0.4), wear=(0.52, 0.58, 0.7), surf='steel', decal=img))
    cp = turned('cap', [(0.0, 0.0605), (0.0318, 0.0605), (0.0322, 0.064), (0.0315, 0.086), (0.029, 0.093), (0.0, 0.094)], 40)
    dense(cp, 0.006)
    shade(cp)
    def ccol(g, n):
        c = hexmix(cap, cap, 0) * (0.8 + 0.3 * np.clip(n[:, 1] * 0.5 + 0.5, 0, 1))[:, None]
        a = np.arctan2(g[:, 2], g[:, 1])
        run = (np.abs(np.sin(a * 3.0 + 0.6)) > 0.96) & (g[:, 0] > 0.066 + 0.01 * np.abs(np.sin(a * 7)))
        return np.where(run[:, None], C(col) * 0.8, c)
    paint(cp, ccol, edge=0xf0e0d0)
    give(cp, M_PLASTIC)
    m = join([can, cp], 'main')
    budget(m)
    xform(m, RZ(math.pi / 2))                     # stood up, the cap on top (as a can is left)
    ground([m])
    finish([m], 384, 160, key, angle=70)


def build_soda(key, col=0xc8201c, band=0xf4f0e8, accent=0x1a1a1a):
    reset(24)
    imats(globals())
    R = 0.0331
    prof = [(0.0, -0.061), (0.02, -0.0608), (0.026, -0.0592), (0.0305, -0.0565), (R, -0.051), (R, 0.044), (0.0302, 0.0525),
            (0.027, 0.0575), (0.027, 0.0595), (0.0281, 0.0606), (0.027, 0.0618), (0.0, 0.0592)]
    can = turned('can', prof, 40)
    dense(can, 0.008)
    displace(can, lambda g, n: -0.003 * np.exp(-(((g[:, 0] - 0.01) / 0.014) ** 2 + ((g[:, 2] + 0.02) / 0.012) ** 2)) * (g[:, 2] < 0))
    shade(can)
    art = canvas(256, 512, col)
    shape(art, lambda u, v: (np.abs(v - 0.55 - 0.12 * np.sin(u * 2 * math.pi * 2)) < 0.07).astype(float), band)
    shape(art, lambda u, v: (np.abs(v - 0.69 - 0.1 * np.sin(u * 2 * math.pi * 2 + 0.5)) < 0.018).astype(float), accent)
    for c0 in (0.25, 0.75):
        rect(art, c0 - 0.14, 0.18, c0 + 0.14, 0.34, band)
        rect(art, c0 - 0.11, 0.21, c0 + 0.11, 0.31, col)
    print_rows(art, 0.05, 0.86, 0.6, 0.94, band, 1, 44)
    grunge(art, 0.08, 45)
    img = decal_image(key + '_art', art)
    decal_uv_fn(can, lambda p, n: (((math.atan2(p[2], p[1]) / (2 * math.pi)) % 1.0, (p[0] + 0.05) / 0.093) if (-0.05 < p[0] < 0.043 and abs(n[0]) < 0.5) else None))
    paint(can, lambda g, n: hexmix(0x8a9298, 0xa8b0b4, smooth(-0.5, 0.5, nz(g, 600, 46))), edge=0xc0c8cc)
    give(can, material(key + '_can', grain=(800, 0.05), ao=(0.003, 0.4), wear=(0.52, 0.58, 0.7), surf='steel', decal=img))
    tab = extrude('tab', [(-0.006, -0.004), (0.012, -0.0045), (0.014, 0.0), (0.012, 0.0045), (-0.006, 0.004), (-0.008, 0.0)], 0.0008, bevel=0.0003, segs=1)
    xform(tab, M(T(0.0598, 0.004, 0), RZ(math.pi / 2)))
    hardi(tab, M_ALU, lambda g, n: hexmix(0x9aa2a8, 0xc0c8cc, 0.5), edge=0xe0e6ea)
    m = join([can, tab], 'main')
    budget(m)
    xform(m, RZ(math.pi / 2))                     # stood up, the ring pull on top
    ground([m])
    finish([m], 384, 160, key, angle=70)


def build_extinguisher(key, body=0xc01e18):
    reset(24)
    imats(globals())
    R = 0.055
    prof = [(0.0, 0.0), (0.03, 0.0), (0.045, 0.002), (0.052, 0.006), (R, 0.014), (R, 0.27), (0.052, 0.292), (0.042, 0.305), (0.026, 0.312), (0.019, 0.313), (0.0, 0.313)]
    cyl_ = lathe('body', prof, 44)
    dense(cyl_, 0.014)
    shade(cyl_)
    art = canvas(320, 256, 0xf2f0ea)
    rect(art, 0.0, 0.0, 1.0, 0.16, body)
    rect(art, 0.06, 0.22, 0.94, 0.3, 0x2a2a2a)
    for k, c in enumerate((0x2a6ac8, 0xe8c020, 0x3a9a3a)): rect(art, 0.08 + k * 0.3, 0.36, 0.3 + k * 0.3, 0.5, c)
    print_rows(art, 0.06, 0.56, 0.94, 0.92, 0x3a3a3a, 7, 47)
    grunge(art, 0.08, 48)
    img = decal_image(key + '_label', art)
    decal_uv_fn(cyl_, lambda p, n: ((math.atan2(p[0], p[2]) + 0.75) / 1.5, 1 - (p[1] - 0.08) / 0.15) if (0.08 < p[1] < 0.23 and abs(math.atan2(p[0], p[2])) < 0.75 and abs(n[1]) < 0.5) else None)
    def bcol(g, n):
        c = hexmix(body, body, 0) * (0.88 + 0.12 * nz(g, 300, 49)[:, None]) * (0.9 + 0.15 * np.clip(n[:, 1], 0, 1))[:, None]
        return mixc(c, 0x2a2a2a, (g[:, 1] < 0.006) * 0.8)
    paint(cyl_, bcol, edge=0x8a8a8a)
    give(cyl_, material(key + '_body', grain=(500, 0.05), ao=(0.004, 0.5), wear=(0.515, 0.57, 0.9), surf='paint', decal=img))
    # the valve: a brass collar and body, the outlet to +z
    vb = lathe('valve', [(0.0, 0.31), (0.022, 0.31), (0.022, 0.322), (0.018, 0.326), (0.016, 0.352), (0.012, 0.356), (0.0, 0.356)], 28)
    out_ = rod('outlet', np.linspace(0.0, 0.03, 8), lambda x: 0.0075, 16)
    xform(out_, M(T(0, 0.338, 0.0), RY(-math.pi / 2)))
    vb = join([vb, out_], 'valve')
    hardi(vb, M_BRASS, lambda g, n: hexmix(0x9a7a30, 0xd8b860, smooth(-0.3, 0.7, n[:, 1] + 0.3 * nz(g, 600, 50))), edge=0xf0dca0)
    # the lever (top) and carrying handle (below): pressed steel, black
    def lever(name, y, ang, L):
        lv = extrude(name, [(-0.016, -0.007), (L, -0.006), (L + 0.008, 0.0), (L, 0.006), (-0.016, 0.007)], 0.004, bevel=0.0008, segs=1)
        apply_mods(lv)
        xform(lv, M(T(0, y, 0), RY(ang)))
        return lv
    lv1 = lever('lever', 0.36, 0.0, 0.11)
    xform(lv1, M(T(0, 0.36, 0), RZ(math.radians(8)), T(0, -0.36, 0)))
    lv2 = lever('carry', 0.345, 0.0, 0.1)
    lv = join([lv1, lv2], 'levers')
    hardi(lv, M_PAINT, lambda g, n: hexmix(0x1c1c1e, 0x2e2e32, smooth(-0.3, 0.7, n[:, 1])), edge=0x8a9098)
    # the gauge on the valve's -z side, facing out
    gg = lathe('gauge', [(0.0, 0.0), (0.016, 0.0), (0.017, 0.004), (0.015, 0.0065), (0.0, 0.0065)], 28)
    xform(gg, M(T(0, 0.335, -0.018), RX(-math.pi / 2)))
    def gcol(g, n):
        face = n[:, 2] < -0.8
        rr = np.hypot(g[:, 0], g[:, 1] - 0.335)
        a = np.arctan2(g[:, 1] - 0.335, g[:, 0])
        d = np.where(((a > 0.4) & (a < 1.6))[:, None], C(0x3aa03a, len(g)), np.where((a >= 1.6)[:, None], C(0xd03a2a, len(g)), C(0xf0ece0, len(g))))
        d = np.where((rr < 0.009)[:, None], C(0xf0ece0, len(g)), d)
        d = mixc(d, 0x1a1a1a, (np.abs(a - 1.0) < 0.06) * (rr < 0.012))
        return np.where(face[:, None], d, hexmix(0x9aa2a8, 0xc8d0d4, 0.5) * np.ones((len(g), 1)))
    paint(gg, gcol)
    give(gg, M_CHROME)
    # the hose: from the outlet, down the side to the nozzle clipped at the foot
    pts = [(0.0, 0.338, 0.028), (0.0, 0.33, 0.05), (0.01, 0.30, 0.064), (0.02, 0.22, 0.064), (0.025, 0.12, 0.063), (0.02, 0.07, 0.062)]
    hs = skin_tube('hose', pts, [0.0075, 0.0072, 0.007, 0.007, 0.007, 0.0075], sub=1)
    nzl = turned('nozzle', [(0.0, -0.035), (0.007, -0.035), (0.011, -0.028), (0.012, 0.0), (0.0095, 0.004), (0.0, 0.004)], 20)
    xform(nzl, M(T(0.02, 0.07, 0.062), RZ(-math.pi / 2)))
    hs = join([hs, nzl], 'hose')
    dense(hs, 0.008)
    shade(hs)
    paint(hs, lambda g, n: hexmix(0x1a1a1c, 0x2c2c30, smooth(-0.3, 0.7, n[:, 1] + 0.3 * nz(g, 400, 51))), edge=0x5a5a5e)
    give(hs, M_RUBBER)
    # the pin ring and a yellow tamper tag
    pin = loop_ring('pin', 0.0, -0.034, 0.008, 0.008, 0.0013, 0.0013, n=20, m=8, y=0.352)
    xform(pin, M(T(0, 0.352, -0.034), RX(math.pi / 2), T(0, -0.352, 0.034)))
    hardi(pin, M_STEEL, lambda g, n: hexmix(0x8a929a, 0xc0c8d0, 0.5))
    tag = box('tag', (0.0, 0.331, -0.0355), (0.022, 0.03, 0.0012), bevel=0.0004, segs=1)
    apply_mods(tag)
    hardi(tag, M_PLASTIC, lambda g, n: hexmix(0xe8c020, 0xf0d040, 0.5))
    m = join([cyl_, vb, lv, gg, hs, pin, tag], 'main')
    budget(m)
    ground([m])
    finish([m], 512, 192, key, angle=60)
