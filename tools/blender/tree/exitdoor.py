"""the way out: the little door by which one leaves the skill tree"""
from treekit import *
def exitdoor(k):
    [k.b((x, 0.5, 0), (0.07, 1.04, 0.14), 0xd8d0b8) for x in (-0.33, 0.33)]; k.b((0, 1.02, 0), (0.73, 0.07, 0.14), 0xd8d0b8); k.b((0, 0.49, -0.06), (0.6, 0.98, 0.01), 0xfff8d8, kind='g'); H = lambda x, y, z=0.0: (-0.3 + x * math.cos(0.95), y, x * math.sin(0.95) + z); k.b(H(0.28, 0.49), (0.56, 0.97, 0.045), 0x3a8a6a, rot=(0, -54, 0)); [k.b(H(0.28, y, 0.02), (0.38, 0.34, 0.03), 0x2e7056, rot=(0, -54, 0)) for y in (0.73, 0.27)]; k.s(H(0.5, 0.47, 0.05), 0.035, BRASS, n=4); k.b((0, 1.13, 0.02), (0.44, 0.13, 0.08), 0x2ad070, kind='g'); k.e([(-0.1, 0.03), (0.03, 0.03), (0.03, 0.07), (0.12, 0), (0.03, -0.07), (0.03, -0.03), (-0.1, -0.03)], 0.02, WHITE, at=(0, 1.13, 0.065), kind='g')
if __name__ == '__main__': build('exitdoor', exitdoor, sys.argv[1])  # python exitdoor.py public/models/tree/exitdoor.glb
