"""
THE BENCH DESK (round 44, src/ui/menus/bench): settings and controls as one machine on a bench. An olive steel control desk
with a deep tube on the left and a bank of controls on the right that turns over from page to page; on the bench in front of
it a heavy keyboard and a mouse. Front view in mm; the desk is 470 x 290, its bank window 262 x 214 at (90, 6).
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(20)
objs = []
def P(o): objs.append(o); return o
k = dict(ao=7, grain=0.03)
OLIVE = mat('olive', 0x6b7a38, 0xb8b488, chips=0.6, chip_w=1.3, blotch=0.2, scratch=0.35, grime=0.6, rust=0.12, streak=0.25, two=0x59692f, surf='paint', **k)
PLATE = mat('plate', 0x8a9650, 0xd0cc9c, chips=0.5, chip_w=1.2, blotch=0.16, scratch=0.4, grime=0.5, streak=0.15, surf='paint', **k)
YELLOW = mat('yellow', 0xe0a818, 0xfff0a8, chips=0.55, blotch=0.14, scratch=0.3, grime=0.5, surf='paint', **k)
BRASS = mat('brass', 0xc88a2c, 0xffe08a, chips=0.5, blotch=0.22, scratch=0.4, grime=0.55, surf='steel', **k)
STEEL = mat('steel', 0x9aa6aa, 0xf4fbff, chips=0.6, blotch=0.16, scratch=0.5, grime=0.5, rust=0.08, surf='steel', **k)
DARK = mat('dark', 0x33372b, 0x84887a, chips=0.5, blotch=0.15, grime=0.4, surf='paint', **k)
BLACK = mat('black', 0x191b16, 0x5a5c50, chips=0.35, blotch=0.15, grime=0.3, surf='plastic', **k)
BONE = mat('bone', 0xe8dcb4, 0xfffbe8, chips=0.25, chip_w=0.8, blotch=0.12, scratch=0.15, grime=0.45, surf='plastic', **k)
GREY = mat('grey', 0xb6b49a, 0xf0eed8, chips=0.25, chip_w=0.8, blotch=0.12, scratch=0.15, grime=0.45, surf='plastic', **k)
RED = mat('red', 0xc03a22, 0xff9a80, chips=0.4, blotch=0.12, grime=0.4, surf='plastic', **k)
RUB = mat('rub', 0x24241f, 0x4a4a42, chips=0.2, blotch=0.15, grime=0.3, surf='rubber', **k)
TX, TY, TW, TH = -148, 40, 142, 102; BX, BY, BW, BH = 90, 6, 262, 214
KEYS = [(-196 + i * 48, -46 - j * 36) for j in range(2) for i in range(3)]
b = [slab('ca', chamfer(470, 290, 20), -60, 0, OLIVE, 4, segs=3, holes=[(chamfer(TW + 10, TH + 10, 12, TX, TY), None), (chamfer(BW, BH, 8, BX, BY), None)] + [(chamfer(40, 28, 4, x, y), None) for x, y in KEYS])]
b += [slab('bz', chamfer(TW + 26, TH + 26, 18, TX, TY), -4, 9, DARK, 2.6, segs=3, holes=[(chamfer(TW + 2, TH + 2, 10, TX, TY), None)]), slab('bz2', chamfer(TW + 8, TH + 8, 12, TX, TY), -26, 3, BLACK, 1, holes=[(chamfer(TW - 5, TH - 5, 9, TX, TY), None)])]
for sx in (-1, 1):
    for sy in (-1, 1): b.append(screw('bs', TX + sx * (TW / 2 + 5), TY + sy * (TH / 2 + 5), 7.6, 3.2, BRASS, sx * 0.7 + sy)); b.append(screw('cs', sx * 222, sy * 132, -0.4, 4.6, STEEL, sx + sy))
b += [slab('bf', chamfer(BW + 14, BH + 14, 12, BX, BY), -3, 6, BRASS, 2, segs=3, holes=[(chamfer(BW, BH, 8, BX, BY), None)]), slab('bw', rect(BW + 8, BH + 8, BX, BY), -58, -54, BLACK, 0)]
for x, y in KEYS: b.append(slab('kr', chamfer(46, 34, 6, x, y), -2, 3, DARK, 1, holes=[(chamfer(40, 28, 4, x, y), None)]))
b += [slab('hz', rect(444, 7, 0, -138.5), -1, 1.6, YELLOW, 0.6)] + [slab('hz2', [(x, -142), (x + 7, -142), (x + 14, -135), (x + 7, -135)], 1.2, 2.2, BLACK, 0) for x in range(-220, 212, 14)]
b += [slab('vn', chamfer(142, 13, 4, TX, 126), -1, 2, DARK, 0.7, holes=[(rect(5, 7, TX - 60 + i * 10, 126), None) for i in range(13)]), slab('vb', rect(138, 11, TX, 126), -3, -1, BLACK, 0)]
for s in (-1, 1): b.append(tube('hd', [(s * 235, 70, -30), (s * 252, 64, -24), (s * 252, -20, -24), (s * 235, -26, -30)], 5, STEEL, 50, 12))
b += [slab('ft', chamfer(60, 14, 4, x, -150), -52, -8, RUB, 1.4) for x in (-180, 180)]
P(weld(b, 'desk'))
# the bank: a plate that turns over
q = [slab('p1', chamfer(BW - 4, BH - 4, 7), -5, 0, PLATE, 1.4, segs=2)]
for sx in (-1, 0, 1):
    for sy in (-1, 1): q.append(screw('ps', sx * (BW / 2 - 9), sy * (BH / 2 - 8), -0.3, 3.0, STEEL, sx * 2 + sy))
q += [turn('px', [(0, 0), (4, 0), (4, 6), (0, 6)], STEEL, 16, M(T(s * (BW / 2 - 2) - (6 if s < 0 else 0), 0, -2.5), RY(math.pi / 2))) for s in (-1, 1)]; P(weld(q, 'bank'))
# a fader: its slot with a cut scale, and the cap that runs in it
f = [slab('f1', chamfer(104, 16, 4), -0.5, 1.6, DARK, 0.7, holes=[(chamfer(94, 4, 1.8), None)]), slab('f2', rect(96, 6), -2.4, -1.4, BLACK, 0)] + [slab('f3', rect(0.9, 3.4 if i % 5 else 5, -45 + i * 9, 5.4 if i % 5 else 4.8), 1.4, 2.1, BONE, 0) for i in range(11)]; P(weld(f, 'slot'))
P(weld([slab('c1', chamfer(13, 22, 2.4), 1, 11, BLACK, 1.8, segs=3), slab('c2', rect(2.4, 20.4), 10, 11.8, RED, 0.5), slab('c3', rect(1.4, 18, -4), 10.4, 11.6, BLACK, 0.4), slab('c4', rect(1.4, 18, 4), 10.4, 11.6, BLACK, 0.4), slab('c5', rect(3, 3.4), -2, 2, STEEL, 0)], 'cap'))
# a selector: a turned skirt and a pointer knob with a cut line
P(weld([turn('r1', [(0, -0.5), (17, -0.5), (17, 1.0), (15.4, 2.2), (0, 2.2)], BRASS, 48)], 'ring'))
def kn(g): a = np.arctan2(g[:, 1], g[:, 0]); r = np.hypot(g[:, 0], g[:, 1]); return np.where((r > 9.6) & (g[:, 2] > 4), 1 - 0.09 * (np.cos(a * 12) > 0.35), 1.0)
kb = turn('k1', [(0, 2), (12.6, 2), (12.6, 4.4), (11.0, 5.4), (10.4, 15), (9.0, 16.6), (0, 16.6)], BLACK, 72); g = get_co(kb); s_ = kn(g); g[:, 0] *= s_; g[:, 1] *= s_; set_co(kb, g); P(weld([kb, turn('k2', [(0, 16.2), (7.8, 16.2), (7.4, 17.4), (0, 17.4)], STEEL, 36), slab('k3', rect(1.8, 11, 0, 7), 15.6, 17.9, YELLOW, 0.3)], 'knob'))
# a bat switch and its plate
P(weld([slab('t1', chamfer(22, 34, 5), -0.5, 2, STEEL, 0.9), turn('t2', [(0, 1.6), (7.6, 1.6), (7.6, 4.4), (6.0, 6.0), (0, 6.0)], BRASS, 6), screw('t3', 0, 13, 1.6, 1.8, STEEL, 0.6), screw('t4', 0, -13, 1.6, 1.8, STEEL, 1.5)], 'switch'))
P(weld([turn('l1', [(0, 0), (3.4, 0), (2.6, 9), (3.6, 16), (4.6, 21), (4.0, 24.4), (0, 25.6)], BONE, 24)], 'bat')); P(weld([slab('u1', chamfer(15, 15, 3), -0.5, 6, BONE, 1.6, segs=3)], 'push'))
P(weld([turn('j1', [(3.0, -0.5), (6.2, -0.5), (6.2, 1.8), (5.0, 3.0), (3.6, 2.8), (3.0, 1)], BRASS, 28)], 'jewel'))
# the page key: a deep cap with a well for its picture
P(slab('pkey', chamfer(38.6, 26.6, 4), -12, 5, BONE, 1.8, holes=[(chamfer(32, 20, 2.4), 3.8)], segs=3))
# ---- the keyboard: caps by their width in units of 19 mm (x right, y away from the hands, z up), and the tray they sit in
def cap(n, u, m=BONE):
    w = u * 19 - 1.4; prof = [(0, w, 17.6, 0), (6.6, w - 4.6, 13.4, 0.9), (7.6, w - 6.0, 12.2, 1.0)]; me = bmesh.new(); rings = []
    for z, a, c, dy in prof: rings.append([me.verts.new(V(x, y, zz)) for x, y, zz in [(-a / 2, -c / 2 + dy, z), (a / 2, -c / 2 + dy, z), (a / 2, c / 2 + dy, z + (0.9 if z > 1 else 0)), (-a / 2, c / 2 + dy, z + (0.9 if z > 1 else 0))]])
    for r0, r1 in zip(rings, rings[1:]):
        for i in range(4): me.faces.new([r0[i], r0[(i + 1) % 4], r1[(i + 1) % 4], r1[i]])
    me.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(me, faces=me.faces); d = bpy.data.meshes.new(n); me.to_mesh(d); o = link(bpy.data.objects.new(n, d)); bevel_mod(o, 0.55, 2, 0.3); shade(o, 0.6); give(o, m); return o
for n, u in (('cap1', 1), ('cap1h', 1.25), ('cap1q', 1.5), ('cap1x', 1.75), ('cap2', 2), ('cap2q', 2.25), ('cap2x', 2.75), ('cap6', 6.25)): P(cap(n, u, GREY if n not in ('cap1', 'cap6') else BONE))
kbw = 15.4 * 19 + 74; e = [slab('kb', chamfer(kbw + 8, 148, 12), -16, -1, OLIVE, 3, segs=3, holes=[(chamfer(15 * 19 + 4, 5.35 * 19 + 5, 3, -31, -6), -9), (chamfer(3 * 19 + 4, 2 * 19 + 5, 3, 153, -37.8), -9)]), slab('kp', rect(15 * 19 + 8, 5.35 * 19 + 9, -31, -6), -11, -9.4, BLACK, 0), slab('kp2', rect(3 * 19 + 8, 2 * 19 + 9, 153, -37.8), -11, -9.4, BLACK, 0), slab('kh', rect(kbw - 30, 5, 0, 66), -1.4, 0.4, YELLOW, 0.4), tube('kw', [(-60, 74, -9), (-64, 96, -8), (-40, 118, -10), (-70, 150, -12), (-60, 190, -14)], 3.4, RUB, 60, 10), slab('kc', chamfer(56, 20, 4, 153, 34), -2, 1.6, DARK, 0.8)]
for sx in (-1, 1):
    for sy in (-1, 1): e.append(screw('ks', sx * (kbw / 2 - 6), sy * 64, -1.4, 3.4, STEEL, sx + sy))
P(weld(e, 'keyboard'))
m_ = [ellipsoid('m0', (0, 0, -16), (31, 52, 34), None, 20)]; g = get_co(m_[0]); g[:, 2] = np.maximum(g[:, 2], -15); set_co(m_[0], g); shade(m_[0], 0.8); give(m_[0], GREY); m_ += [tube('mw', [(0, 50, -6), (4, 80, -10), (-20, 120, -13), (-10, 180, -14)], 2.6, RUB, 50, 8), slab('ms', rect(0.9, 44, 0, 28), 10, 18.4, BLACK, 0)]; P(weld(m_, 'mouse')); P(weld([turn('mh', [(0, 0), (8, 0), (8, 7), (0, 7)], RUB, 20, M(T(-3.5, 0, 0), RY(math.pi / 2)))], 'wheel'))
finish_ui(objs, 'bench', 1024, fam=18, levels=7, density={'desk': 0.55, 'bank': 0.62, 'keyboard': 0.55, 'mouse': 0.6, 'slot': 0.9, 'cap': 1.2, 'knob': 1.2, 'ring': 1.0, 'switch': 1.0, 'bat': 1.0, 'push': 1.0, 'jewel': 1.0, 'pkey': 0.9, 'wheel': 0.8, **{c: 0.95 for c in ('cap1', 'cap1h', 'cap1q', 'cap1x', 'cap2', 'cap2q', 'cap2x', 'cap6')}})
