"""
THE INSTANT CAMERA (item 'camera_polaroid', and the camera every unit raises on P: src/photo/finder.ts). A boxy cream
instant camera with the four-colour stripe down its front, seen most of the time from BEHIND, held up in two hands: so
the back is the good side. Eyepiece with a rubber cup, the film door with its hinge, latch and window, a worn grip,
the frame counter, the print slot with steel rollers along the top, a hump over the lens, the flash bar, strap lugs.
Yellowed plastic, dirty seams, a chipped corner, a strip of yellow institute tape with a black bar on the door.
Item frame: standing on its base at y = 0, the lens facing +z, 0.14 wide.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)

M_SH = material('cam_shell', grain=(300, 0.05), ao=(0.012, 0.6), cav=0.1, wear=(0.5, 0.6, 0.4), surf='plastic', gloss=0.25)
M_BK = material('cam_black', grain=(420, 0.09), ao=(0.01, 0.55), cav=0.08, wear=(0.5, 0.6, 0.5), surf='rubber')
M_ST = material('cam_steel', grain=(500, 0.08), ao=(0.008, 0.6), wear=(0.5, 0.6, 0.5), surf='steel', gloss=0.6)
M_GL = material('cam_glass', grain=(500, 0.02), ao=(0.006, 0.3), surf='glass', gloss=0.9)

W, D = 0.07, 0.044
shell, black, steel, glass = [], [], [], []

# ---- the shell: a stepped box, the back upright, the front leaning out at the foot
prof = [(-D, 0.0), (D + 0.014, 0.0), (D + 0.014, 0.03), (D + 0.002, 0.044), (D, 0.086), (D - 0.012, 0.1), (-D + 0.004, 0.1), (-D, 0.094)]
body = extrude('body', [(z, y) for z, y in prof], 2 * W, np.array([[0, 1, 0, -W], [0, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1.0]]), bevel=0.0035)
shell.append(body)
# the hump over the lens and the flash bar
shell.append(box('hump', (0.0, 0.106, 0.008), (0.062, 0.022, 0.05), None, 0.004))
black.append(box('flashbar', (0.044, 0.074, D + 0.004), (0.034, 0.02, 0.012), None, 0.002))
glass.append(box('flashglass', (0.044, 0.074, D + 0.0105), (0.028, 0.014, 0.003), None, 0.0008))
# ---- the lens
black.append(cyl('barrel', (-0.008, 0.056, D + 0.012), 0.031, 0.028, 14, None, 0.002, 'z'))
steel.append(cyl('ring', (-0.008, 0.056, D + 0.026), 0.025, 0.006, 14, None, 0.001, 'z'))
glass.append(cyl('lens', (-0.008, 0.056, D + 0.028), 0.018, 0.005, 12, None, 0.001, 'z'))
# ---- the top: the print slot between two steel rollers, the red shutter, the counter
black.append(box('slotwell', (0.0, 0.1, -0.026), (0.112, 0.006, 0.02), None, 0.001))
steel.append(cyl('rollA', (0.0, 0.103, -0.0205), 0.0034, 0.1, 8, None, 0.0, 'x'))
steel.append(cyl('rollB', (0.0, 0.103, -0.0315), 0.0034, 0.1, 8, None, 0.0, 'x'))
black.append(box('shutwell', (0.053, 0.1, 0.012), (0.024, 0.005, 0.024), None, 0.001))
shutter = cyl('shutter', (0.053, 0.105, 0.012), 0.0085, 0.009, 10, None, 0.0012, 'y')
# ---- the back: eyepiece, film door, hinge, latch, window, counter
black.append(box('eyecup', (-0.036, 0.098, -D - 0.006), (0.036, 0.028, 0.016), None, 0.004))
glass.append(box('eyeglass', (-0.036, 0.098, -D - 0.0145), (0.02, 0.014, 0.002), None, 0.0006))
door = box('door', (0.0, 0.041, -D - 0.0025), (0.118, 0.066, 0.006), None, 0.0022)
shell.append(door)
steel.append(cyl('hinge', (0.0, 0.0065, -D - 0.005), 0.0038, 0.1, 8, None, 0.0, 'x'))
black.append(box('latch', (0.0, 0.071, -D - 0.0065), (0.026, 0.011, 0.006), None, 0.0015))
black.append(box('winframe', (0.034, 0.045, -D - 0.006), (0.03, 0.022, 0.004), None, 0.0012))
glass.append(box('window', (0.034, 0.045, -D - 0.0082), (0.022, 0.014, 0.0016), None, 0.0004))
black.append(box('counterframe', (0.03, 0.09, -D - 0.002), (0.02, 0.013, 0.006), None, 0.001))
glass.append(box('counter', (0.03, 0.09, -D - 0.0052), (0.013, 0.008, 0.0014), None, 0.0003))
# ribs to hold it by, both ends, and the strap lugs
for s in (-1, 1):
    for i in range(4):
        black.append(box(f'rib{s}{i}', (s * (W + 0.0012), 0.022 + i * 0.014, -0.016), (0.0045, 0.008, 0.044), None, 0.001))
    steel.append(torus(f'lug{s}', 0.0065, 0.0016, 10, 5, (s * (W + 0.004), 0.088, -0.006)))
for i in range(4):
    steel.append(cyl(f'screw{i}', ((-1 if i % 2 else 1) * 0.053, 0.016 if i < 2 else 0.066, -D - 0.0058), 0.0028, 0.0016, 8, None, 0.0, 'z'))

shell = join(shell, 'shell'); black = join(black, 'black'); steel = join(steel, 'steel'); glass = join(glass, 'glass')

STRIPE = [0xc8302a, 0xe8862a, 0xf0c419, 0x3a8a4a]
def shcol(g, n):
    x, y, z = g[:, 0], g[:, 1], g[:, 2]
    c = hexmix(0xd6cdb2, 0xefe8d2, smooth(-0.5, 0.6, nz(g, 40, 3, 2) + n[:, 1] * 0.4))
    # the sun has yellowed the top and the outer edges
    c = c + (C(0xd8b868) - c) * (smooth(0.05, 0.1, y) * smooth(-0.3, 0.6, nz(g, 24, 5)) * 0.4)[:, None]
    # the four stripes run over the foot and up the front
    for i, h in enumerate(STRIPE):
        inb = (np.abs(x - (-0.047 + i * 0.0085)) < 0.0038) & (n[:, 2] > 0.25) & (y < 0.09)
        c = np.where(inb[:, None], C(h) * np.ones_like(c), c)
    # the institute's tape across the film door: yellow, a black bar, one end lifting
    tape = (z < -D - 0.004) & (np.abs(y - 0.026) < 0.0075) & (x > -0.052) & (x < 0.012)
    c = np.where(tape[:, None], hexmix(0xe8b01c, 0xf6cc38, smooth(-0.4, 0.5, nz(g, 300, 9))), c)
    bar = tape & (((x + 0.05) * 90) % 1.0 < 0.36)
    c = np.where(bar[:, None], C(0x201c18) * np.ones_like(c), c)
    # thumbs and dirt
    grime = smooth(0.2, 0.75, nz(g, 34, 12, 2) * 0.5 + 0.5) * smooth(0.03, 0.0, y) + smooth(0.35, 0.8, nz(g, 60, 15) * 0.5 + 0.5) * smooth(0.05, 0.07, np.abs(x)) * 0.6
    return c + (C(0x5c4c38) - c) * (np.clip(grime, 0, 1) * 0.55)[:, None]
paint(shell, shcol, edge=0xfff8e4); give(shell, M_SH)

def bkcol(g, n):
    c = hexmix(0x26262c, 0x3c3c44, smooth(-0.5, 0.6, nz(g, 120, 21) + n[:, 1] * 0.6))
    return c
paint(black, bkcol, edge=0x74747e); give(black, M_BK)
def stcol(g, n): return hexmix(0x8a94a0, 0xd6dee6, smooth(-0.6, 0.7, n[:, 1] + 0.4 * nz(g, 200, 31)))
paint(steel, stcol, edge=0xf4f8fc); give(steel, M_ST)
def glcol(g, n):
    x, y, z = g[:, 0], g[:, 1], g[:, 2]
    c = hexmix(0x1c2c44, 0x4a7ca0, smooth(-0.3, 1.0, (y - 0.056) * 40 + (x + 0.008) * -18))
    c = np.where(((np.abs(x - 0.044) < 0.016) & (z > 0))[:, None], hexmix(0xd8dce0, 0xffffff, smooth(-0.5, 0.5, nz(g, 260, 41))), c)
    c = np.where(((z < 0) & (x > 0.02) & (y > 0.08))[:, None], C(0xf0e8d0) * np.ones_like(c), c)             # the counter's paper dial
    c = np.where(((z < 0) & (x > 0.02) & (y < 0.08))[:, None], hexmix(0xc8b890, 0xe8dcb8, smooth(-0.3, 0.3, nz(g, 200, 42))), c)   # the film pack behind its window
    c = np.where(((z < 0) & (x < 0))[:, None], hexmix(0x2a4a58, 0x9ad0d8, smooth(0.09, 0.106, y)), c)
    return c
paint(glass, glcol, edge=0xe8f4ff); give(glass, M_GL)
def shc(g, n): return hexmix(0xb01c18, 0xe8382c, smooth(-0.2, 0.8, n[:, 1]))
paint(shutter, shc, edge=0xff9080); give(shutter, M_SH)

main = join([shell, black, steel, glass, shutter], 'main')
main.data.name = 'main'
print('[camera_polaroid] tris', tris(main))
finish_pixel([main], 'item_camera_polaroid', tpm=420, poly=1500, spikes=0.9)
