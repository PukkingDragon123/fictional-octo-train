"""
THE CONTROL CABINET (round 45): the settings page (src/ui/menus/system). A steel cabinet with a tube, a block of lit keys
and an open bay; each control of the game is a module that slides into the bay. One unit is one pixel of the 640 x 360 page
(the plate runs wider and taller for other screens). Where things are is in src/ui/menus/system/parts.ts.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from platekit import *
import blkit as _bk
reset(12); studio(int(os.environ.get('SPP', 6))); K = KIT; P = Plates(int(os.environ.get('SS', 3))); ONLY = [a for a in os.environ.get('ONLY', '').split(',') if a]
def want(n): return not ONLY or n in ONLY
WHITE = pm('white_', 0xe6e2d4, rough=0.6, grime=0.0, mottle=0.12, wear=0); BLACKI = pm('blacki', 0x17171a, rough=0.6, grime=0.0, mottle=0.1); REDI = pm('redi', 0xb03022, rough=0.6, grime=0.0, mottle=0.1)
AMBER = pm('amber', 0xffb648, rough=0.2, grime=0.0, mottle=0.0, glow=2.6); AMB0 = pm('amb0', 0x7a4a12, rough=0.12, grime=0.3, mottle=0.0, coat=1.0); LEG0 = pm('leg0', 0x8f8c80, rough=0.3, grime=0.4, mottle=0.06, coat=0.6); LEG1 = pm('leg1', 0xd2bd98, rough=0.3, grime=0.5, mottle=0.08, glow=0.10)

CX, CY, CW, CH = 0, -62, 616, 216          # the bay
TB = (-232, 114)                            # the tube
KX = [-148 + 32 + i * 64.5 for i in range(7)]; KY = 94       # the page keys
WIRE = K('rubber', 'wire_r', base=0x7a2018, wear=0.0, mottle=0.2); WIREB = K('rubber', 'wire_b', base=0xa89c78, wear=0.0, mottle=0.2)
# ------------------------------------------------------------------------------------------------ the cabinet
if want('cab'):
    W, H = 900, 490
    # the plant room behind: steel sheets, conduit, a cable tray
    num(slab('wall', rect(W + 60, H + 60), -60, -40, K.dark))
    for x in (-420, -372, 372, 420): num(slab('st', rect(5, H + 60, x, 0), -40, -33, K.gun, 0.8))
    for i, x in enumerate((-436, -404, 396, 434)): cable([(x, -270, -34), (x + 2, -80, -32), (x - 2, 90, -32), (x, 270, -34)], 5.5, (K.steely, K.copper, K.steely, K.rubber)[i], [(x, y, -40, 0) for y in (-150, 0, 150)])
    for s in (-1, 1):
        for i, x in enumerate((-250, -120, 60, 210)): cable([(x, s * 180, -34), (x + 8, s * 206, -30), (x - 4, s * 230, -32), (x, s * 270, -34)], 6 - i % 2 * 2, (K.steely, WIRE, K.copper, K.rubber)[i])
        pl(chamfer(120, 372, 6, s * 392, 0), -34, -6, K.enamel, 2.0); vent(s * 392, 110, 84, 90, 9, -6, K.enamel); vent(s * 392, -110, 84, 90, 9, -6, K.enamel); corners(104, 352, s * 392, 0, -6, 3.2); window(s * 392, 10, 60, 40, -6)
    # its carcass and its door
    pl(chamfer(648, 372, 9), -34, -5, K.gun, 2.4, [(chamfer(CW + 12, CH + 12, 4, CX, CY), None), (chamfer(142, 108, 9, *TB), -20), (chamfer(460, 62, 4, 77.5, KY), -14)])
    num(slab('door', chamfer(638, 360, 7), -10, 0, K.enamel, 1.6, holes=[(chamfer(CW + 2, CH + 2, 3, CX, CY), None), (chamfer(138, 104, 9, *TB), None), (chamfer(454, 56, 3, 77.5, KY), -7)]))
    # the bay: deep and dark, copper bars and a wiring loom at the back
    num(slab('bf', rect(CW + 30, CH + 30, CX, CY), -34, -28, K.dark))
    for q in range(2):
        y = CY + 54 - 108 * q
        for d, z in ((-34, -28), (-20, -28)): num(slab('bus', rect(CW + 20, 9, CX, y + d), z, z + 3, K.copper, 0.6))
        for j in range(8): num(slab('ins', chamfer(12, 30, 2, -266 + j * 76, y - 27), -28, -21, K.bone, 1.4)); scr(-266 + j * 76, y - 20, -21, 2); scr(-266 + j * 76, y - 34, -21, 2)
        for j, (m, r) in enumerate(((WIRE, 2.2), (K.rubber, 2.6), (WIREB, 1.8), (K.rubber, 2.2))): o = 8 + j * 9; cable([(-318, y + o, -25), (-120, y + o - 5 + j * 2, -23), (90, y + o + 7 - j * 3, -23), (318, y + o - 2, -25)], r, m)
        for x in (-230, -76, 76, 230): num(slab('cb', chamfer(9, 44, 2, x, y + 22), -28, -18, K.steel, 0.8))
    frame(CW + 11, CH + 11, 5, 5, CX, CY, -2, 4.5, K.gun, 1.2)
    for y in (CY + CH / 2 + 3, CY - CH / 2 - 3):
        for i in range(8): scr(-301 + i * 86, y, 4.5, 1.8, K.brass)
    # the tube's mask and hood
    pl(chamfer(150, 116, 10, *TB), -2, 7, K.gun, 2.2, [(chamfer(130, 96, 11, *TB), None)]); pl(chamfer(134, 100, 12, *TB), -9, 3, K.rubber, 2.4, [(chamfer(120, 86, 11, *TB), None)]); corners(140, 106, *TB, 7, 2.8); num(slab('scr', chamfer(124, 90, 12, *TB), -13, -8, K.crt, 2.5))
    # the page keys' well, each in its own pocket
    frame(460, 62, 5, 3.4, 77.5, KY, -1, 3, K.steel, 1.0)
    for x in KX: frame(65, 57, 3, 1.8, x, KY, -7, -2.0, K.gun, 0.8); num(slab('kw', rect(60, 52, x, KY), -8, -6.8, K.void))
    # over them: a card in a brass holder, louvres, a tag, the two wide keys' pockets
    frame(170, 27, 3, 3, -62, 154, 0, 3.4, K.brass, 0.9); num(slab('cd', rect(165, 22, -62, 154), -0.2, 0.7, K.paper))
    for x in (182, 268): num(slab('bp', chamfer(76, 28, 4, x, 154), -0.6, 0.15, K.void)); frame(81, 33, 4, 2.8, x, 154, -1, 2.6, K.steel, 0.9)
    vent(56, 154, 58, 24, 3, 0, K.enamel); tag(116, 154, 30, 22, 0, 3, seed=4)
    ink(-150, 56, 300, 56, 1.0, 0.02, BLACKI, 0); [ink(-150 + j * 11.25, 56, -150 + j * 11.25, 58.6 + (1.6 if j % 5 == 0 else 0), 0.8, 0.02, BLACKI, 0) for j in range(41)]
    corners(622, 344, 0, 0, 0, 3.6); P.plate('cab', W, H, colors=110); clear()

# ------------------------------------------------------------------------------------------------ the modules
def base(w, h, m=None, i=None, holes=()):
    k = nid(); pl(chamfer(w - 1, h - 1, 2.5), -9, 0, m or K.pale, 1.0, holes, k); corners(w - 9, h - 8, 0, 0, 0, 2.0); return k
def mod(name, w, h):
    P.frames(name, w, h, 1, None, colors=48, shadow=None, cut=0.4); clear()
NY, MY, WY, MW, MH = 41, 4, -40, 88, 108
def plate_():
    lamac(0, NY, 78, 15, 0); window(0, WY, 66, 14, 0)
if want('dial'):
    k = base(MW, MH); plate_(); ticks(0, MY, 24, 27, -2.3, 2.3, 21, 0.02, BLACKI, k, 0.9, 5); cyl(0, MY, 0, [(0, 0), (21.5, 0), (21.5, 1.0), (20, 2.4), (0, 2.4)], K.steel, 48); mod('m_dial', MW, MH)
if want('switch'):
    k = base(MW, MH, K.enamel); plate_(); pl(chamfer(28, 46, 3, 0, MY), 0, 2, K.steel, 0.8); corners(20, 38, 0, MY, 2, 1.7); num(turn('nut', [(0, 0), (11, 0), (11, 3.6), (9.8, 4.6), (0, 4.6)], K.brass, 6, T(0, MY, 2)))
    ink(-28, MY + 9, -28, MY + 19, 2.0, 0.02, BLACKI, k); [ink(-28 + 4.6 * math.cos(a), MY - 12 + 4.6 * math.sin(a), -28 + 4.6 * math.cos(a + 0.55), MY - 12 + 4.6 * math.sin(a + 0.55), 1.7, 0.02, BLACKI, k) for a in np.arange(0, 6.28, 0.524)]
    cyl(29, MY, 0, [(0, 0), (9, 0), (9, 1.8), (7.4, 3.4), (0, 3.4)], K.chrome, 32); mod('m_switch', MW, MH)
if want('push'):
    k = base(MW, MH, K.enamel); plate_(); cyl(0, MY, 0, [(0, 0), (24, 0), (24, 1.6), (21.5, 4), (0, 4)], K.gun, 48); ticks(0, MY, 26, 29, 0, 5.76, 12, 0.02, REDI, k, 1.4); mod('m_push', MW, MH)
if want('fader'):
    k = base(MW * 2, MH); lamac(-24, NY, 116, 15, 0); window(62, NY - 0.5, 36, 14, 0)
    pl(chamfer(158, 30, 3, 0, -6), 0, 2.4, K.gun, 0.8, [(chamfer(148, 7, 3, 0, -6), None)]); num(slab('sl', rect(150, 8, 0, -6), -4, 0.4, K.void)); [scr(sx * 75, -6 + sy * 11, 2.4, 1.7) for sx in (-1, 1) for sy in (-1, 1)]
    for j in range(21): x = -66 + j * 6.6; ink(x, 13, x, 18 + (4 if j % 5 == 0 else 0), 1.0, 0.02, BLACKI, k)
    [num(slab('wd', rect(5.6, 1.5 + j * 0.62, -62.7 + j * 6.6, -34 + j * 0.31), 0, 0.14, REDI if j > 15 else BLACKI), i=k) for j in range(20)]; mod('m_fader', MW * 2, MH)
SW, SH = 102, 216
if want('strip'):
    k = base(SW, SH, K.pale); lamac(0, -95, 84, 15, 0); window(28, -72, 36, 14, 0)
    # the meter: a bone face behind glass in a black bezel
    frame(92, 62, 7, 6, 0, 72, 0, 7, K.bake, 1.8); fk = nid(); num(slab('mf', rect(82, 52, 0, 72), 0, 0.8, K('bone', 'face', grime=0.35, coat=0.0, wear=0)), i=fk)
    ticks(0, 44, 38, 42.5, -0.9, 0.9, 11, 0.85, BLACKI, fk, 1.0, 5); [ink(math.sin(a) * 36, 44 + math.cos(a) * 36, math.sin(a + 0.07) * 36, 44 + math.cos(a + 0.07) * 36, 1.0 if a < 0.36 else 3.0, 0.85, BLACKI if a < 0.36 else REDI, fk) for a in np.arange(-0.9, 0.86, 0.066)]
    pl(chamfer(82, 14, 2, 0, 50), 0.8, 4, K.bake, 0.8); scr(0, 50, 4, 2.4)
    # the slot, off to one side of the reading
    pl(chamfer(24, 118, 3, -14, -23), 0, 2.4, K.gun, 0.8, [(chamfer(7, 106, 3, -14, -23), None)]); num(slab('sl', rect(8, 108, -14, -23), -4, 0.4, K.void)); [scr(-14 + sx * 7.5, -23 + sy * 54, 2.4, 1.7) for sx in (-1, 1) for sy in (-1, 1)]
    for j in range(17): y = -67 + j * 5.5; big = j % 4 == 0; ink(-14 - 16, y, -14 - 20 - (5 if big else 0), y, 1.0, 0.02, BLACKI, k); ink(-14 + 16, y, -14 + 20 + (5 if big else 0), y, 1.0, 0.02, BLACKI, k)
    cyl(28, -40, 0, [(0, 0), (8, 0), (8, 1.8), (6.6, 3.4), (0, 3.4)], K.chrome, 32); mod('m_strip', SW, SH)
# what fills an empty bay
if want('blanks'):
    k = base(MW, MH, K.enamel); vent(0, 0, 66, 78, 9, 0, K.enamel); mod('b_vent', MW, MH)
    k = base(MW, MH, K.enamel); grille(0, 9, 31, 0.02, K.enamel, 5.2); cyl(0, 9, 0, [(35, 0), (38, 0), (38, 1.6), (36, 2.4), (35, 1.6)], K.steel, 60); tag(20, -42, 30, 11, 0, 1, seed=8, bar=False); mod('b_grille', MW, MH)
    k = base(MW, MH, K.enamel); handle(0, 4, 60, 0, K.chrome); tag(-26, 30, 26, 22, 0, 3, seed=2); tag(26, -34, 28, 14, 0, 1, seed=6, bar=False); mod('b_handle', MW, MH)
    k = base(MW, MH, K.enamel, holes=[(chamfer(62, 70, 4, 0, 4), -7)]); num(slab('fw', chamfer(62, 70, 4, 0, 4), -8, -6.5, K.dark)); frame(68, 76, 5, 3.4, 0, 4, 0, 3, K.steel, 0.8)
    for q in range(4): x = -21 + q * 14; cyl(x, 26, -7, [(0, 0), (5.4, 0), (5.4, 4), (4.4, 6), (0, 6)], K.bake, 26); cyl(x, 26, -1, [(0, 0), (3, 0), (3, 1.5), (0, 1.5)], K.brass, 6); num(slab('fz', chamfer(8, 34, 2, x, -5), -7, 1, K.bone if q != 2 else K.red, 1.0)); num(slab('fc', rect(9, 4, x, 9), 0, 1.6, K.brass, 0.3)); num(slab('fc', rect(9, 4, x, -19), 0, 1.6, K.brass, 0.3))
    mod('b_fuse', MW, MH)
    k = base(MW, MH, K.enamel); cyl(0, 6, 0, [(0, 0), (33, 0), (33, 4), (30, 7), (27.5, 7), (27.5, 3), (0, 3)], K.brass, 60); gk = nid(); cyl(0, 6, 3, [(0, 0), (27.4, 0), (27.4, 0.3), (0, 0.3)], K('bone', 'gauge', coat=0, wear=0), 50, i=gk); ticks(0, 6, 20, 24.5, -2.3, 2.3, 21, 3.3, BLACKI, gk, 0.9, 5); o = slab('gn', rect(1.8, 25, 0, 8), 4, 5, REDI, 0.2); xform(o, M(T(0, 6, 0), RZ(0.7))); num(o); cyl(0, 6, 4, [(0, 0), (4, 0), (4, 2), (2.6, 3), (0, 3)], K.bake, 24); tag(0, -42, 36, 11, 0, 1, seed=11, bar=False); mod('b_gauge', MW, MH)
# the keyboard's deck: a rack of wells, and the mat the mouse lies on
U, V_ = 34, 41
if want('deck'):
    k = nid(); wells = [(chamfer(U * 16 + 5, V_ * 5 + 5, 3, -32, 0), -8), (chamfer(62, 176, 4, 271, -10), -5)]
    pl(chamfer(CW - 1, CH - 1, 3), -10, 0, K.gun, 1.2, wells, k); num(slab('wf', rect(U * 16 + 4, V_ * 5 + 4, -32, 0), -9, -7.6, K.void)); num(slab('mt', rect(61, 175, 271, -10), -6, -4.4, K('rubber', 'mat', weave=(2.4, 0.5)))); window(271, 92, 50, 10, 0); corners(CW - 8, CH - 8, 0, 0, 0, 2.0)
    P.frames('m_deck', CW, CH, 1, None, colors=48, shadow=None, cut=0.4); clear()

# ------------------------------------------------------------------------------------------------ what moves
def pivot(objs): 
    o = weld(objs, 'mv'); return o
if want('knob'):
    # a fluted bakelite knob with a white line and a turned cap
    def flute(r, n, d): q = n * 8; return [((r - d * (0.5 + 0.5 * math.cos(i / q * 2 * math.pi * n)) ** 2) * math.cos(i / q * 2 * math.pi), (r - d * (0.5 + 0.5 * math.cos(i / q * 2 * math.pi * n)) ** 2) * math.sin(i / q * 2 * math.pi)) for i in range(q)]
    i1 = nid(); sk = num(turn('sk', [(0, 2.4), (20, 2.4), (20, 5), (17, 7), (0, 7)], K.bake, 48), i=i1); bd = num(slab('kb', flute(16.6, 12, 2.4), 7, 21, K.bake, 1.6)); cp = num(turn('cp', [(0, 21), (10.5, 21), (10.5, 22), (9.4, 22.8), (0, 22.8)], K.chrome, 44)); i2 = nid(); ln = num(slab('ln', rect(2.8, 15, 0, 11), 20.4, 23.2, WHITE, 0.2), i=i2); l2 = num(slab('l2', rect(2.8, 3.4, 0, 18.2), 5, 7.6, WHITE, 0.2), i=i2); all_ = [sk, bd, cp, ln, l2]; N = 25
    def pose(i):
        a = -(-2.3 + 4.6 * i / (N - 1))
        for o in all_: o.rotation_euler = (0, -a, 0)
    P.frames('knob', 50, 54, N, pose, colors=28, shadow=(6, 6), dense=0.4, cy=-4); clear()
if want('caps'):
    def cap(w, h, vert):
        k = nid(); num(slab('cb', chamfer(h if vert else w, w if vert else h, 2), 2, 8, K.steel, 1.2), i=k)
        for s in (-1, 1): num(slab('cr', chamfer(h - 2 if vert else w * 0.32, w * 0.32 if vert else h - 2, 1, 0 if vert else s * w * 0.32, s * w * 0.32 if vert else 0), 8, 14, K.bake, 1.6))
        num(slab('cl', rect(h - 1 if vert else 2.4, 2.4 if vert else h - 1), 8, 9.6, REDI, 0.2))
    cap(26, 36, True); P.sprite('cap_v', 42, 34, colors=24, shadow=(5, 5), dense=0.4, cy=-3); clear()
    cap(24, 34, False); P.sprite('cap_h', 30, 44, colors=24, shadow=(5, 5), dense=0.4, cy=-3); clear()
if want('lever'):
    lv = num(turn('lv', [(0, 0), (2.8, 0), (3.2, 9), (5.0, 20), (5.0, 24), (3.4, 26.4), (0, 27)], K.chrome, 28)); cyl(0, 0, 4, [(0, 0), (7.4, 0), (7.4, 2.4), (5.6, 4.2), (0, 4.2)], K.steel, 30)
    def pose(i): lv.location = V(0, 0, 6); lv.rotation_euler = ((0.66, 0.05, -0.62)[i], 0, 0)
    P.frames('lever', 28, 64, 3, pose, colors=24, shadow=(5, 5), dense=0.4); clear()
if want('lamp'):
    for n, m in (('lamp0', AMB0), ('lamp1', AMBER)): num(turn('ln', [(0, 0), (5.6, 0), (5.6, 1.6), (4.6, 3.8), (2.4, 5.2), (0, 5.6)], m, 28, T(0, 0, 3))); P.sprite(n, 16, 18, colors=16, shadow=None, cy=-1); clear()
if want('pushb'):
    def btn(z): cyl(0, 0, z, [(0, 0), (17.6, 0), (17.6, 5), (16.6, 8), (13.6, 11), (8.6, 13), (0, 13.8)], K('red', 'mush', rough=0.24, coat=0.7), 48)
    btn(4); P.sprite('push0', 46, 52, colors=26, shadow=(5, 5), dense=0.4, cy=-3); clear(); btn(-3); P.sprite('push1', 46, 52, colors=26, shadow=(2, 2), dense=0.4, cy=-3); clear()
if want('keys'):
    # the way back and the way to the makers' own settings: a legend in a black rim; out and pressed in
    def key(w, h, z, leg, rim=K.bake): pl(chamfer(w, h, 4), z - 9, z, rim, 2.0, [(chamfer(w - 8, h - 8, 3), z - 1.6)]); pl(chamfer(w - 9, h - 9, 3), z - 3, z - 0.4, leg, 1.2)
    for n, w, h in (('wide', 72, 25),):
        for q, z in (('0', 7), ('1', 1.5)):
            key(w, h, z, K.pale); P.sprite(f'{n}{q}', w + 4, h + 8, colors=26, shadow=(4, 4) if z > 5 else (1, 1), dense=0.4, cy=-3); clear()
if want('sock'):
    # the page keys as sockets, drawn at the screen's own fineness (two and three pixels to the page's one): a gunmetal frame
    # with a brass lip round an open well (the game draws the light and the picture into it), a screw in each corner
    for f in (2, 3):
        q = f / 2; w, h = 122 * q, 104 * q
        pl(chamfer(w, h, 15 * q), -6 * q, 5 * q, K('gun', 'sockg', mottle=0.05, tarnish=None), 3.4 * q, [(chamfer(w - 17 * q, h - 17 * q, 10 * q), None)], segs=3); frame(w - 13 * q, h - 13 * q, 12 * q, 3.6 * q, 0, 0, 2 * q, 8.5 * q, K('steel', 'socks', mottle=0.04, tarnish=None), 1.5 * q); frame(w - 17 * q, h - 17 * q, 10 * q, 3.4 * q, 0, 0, 0, 7 * q, K.brass, 1.3 * q)
        for sx in (-1, 1):
            for sy in (-1, 1): scr(sx * (w / 2 - 6.4 * q), sy * (h / 2 - 6.4 * q), 4.2 * q, 3.0 * q, K.brass)
            for y in (-15, -5, 5, 15): pl(rect(3.0 * q, 5.4 * q, sx * (w / 2 - 3.6 * q), y * q), 4 * q, 6.4 * q, K.bake, 0.7 * q)
            for x in (-24, -14, 14, 24): pl(rect(5.4 * q, 3.0 * q, x * q, sx * (h / 2 - 3.6 * q)), 4 * q, 6.4 * q, K.bake, 0.7 * q)
        P.sprite('sock%d' % f, round(w) + 6, round(h) + 10, colors=30, shadow=(3 * f, 4 * f), dense=0.4, cy=-2 * q); clear()
if want('kcap'):
    def keycap(w, z, m):
        h = V_ - 2; q = 5; x, y = w / 2, h / 2; vs = [(-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z), (-x + 4, -y + 6, z + 10), (x - 4, -y + 6, z + 10), (x - 4, y - 3, z + 10), (-x + 4, y - 3, z + 10)]
        o = _bk.obj('kc', [(a, b, c) for a, b, c in vs], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]); recalc(o); bevel_mod(o, 1.8, 3, 0.4); shade(o, 0.7); give(o, m); num(o)
    KB = K('bone', 'kbone', base=0xb8b09a, wear=0.35); KD = K('dark', 'kdark', base=0x3e4246, chips=0.0, wear=0.5, under=0x767c80, under_metal=0.0)
    for u in (1, 1.25, 1.5, 1.75, 2, 2.25, 6.25):
        for c, m in (('b', KB), ('d', KD)):
            for q, z in (('0', 0), ('1', -6)): w = round(U * u) - 2; keycap(w, z, m); P.sprite(f'k{c}{q}_{u}', w, V_ + 4, colors=18, shadow=None, cy=-3); clear()
if want('mouse'):
    # seen from above: a bone shell, two keys, a wheel
    pts = [(math.copysign(abs(math.cos(a)) ** 0.8, math.cos(a)) * 25, math.copysign(abs(math.sin(a)) ** 0.8, math.sin(a)) * 43) for a in np.linspace(0, 2 * math.pi, 60)[:-1]]
    KB2 = K('bone', 'kb2', base=0xb8b09a); o = slab('ms', pts, -4, 12, KB2, 7.0, segs=6); boolean(o, slab('gr', rect(1.4, 40, 0, 26), 8, 20, KB2)); boolean(o, slab('g2', rect(60, 1.4, 0, 6), 8, 20, KB2)); boolean(o, slab('g3', chamfer(9, 20, 2, 0, 24), 4, 20, KB2)); num(o); wh = turn('wl', [(0, -2.6), (7, -2.6), (7.4, 0), (7, 2.6), (0, 2.6)], K.rubber, 26); xform(wh, M(T(0, 24, 8), RY(math.pi / 2))); num(wh)
    cable([(0, 42, 2), (2, 54, 0), (-2, 70, -2), (0, 90, -4)], 2.0, K.rubber); P.sprite('mouse', 56, 130, colors=26, shadow=(5, 5), dense=0.4, cy=18); clear()
P.save(os.environ.get('NAME', 'system'))
