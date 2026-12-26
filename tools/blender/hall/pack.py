"""every finished thing into one file the game can stream: things.glb-like pack: python pack.py <out dir> [name ...] (default: what the floors use)"""
import sys, os, json, struct, glob; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
WORK = os.environ.get('HALL_WORK', '/tmp/limbo-hall-work'); out = sys.argv[1]; used = set(sys.argv[2:])
if not used:
    for f in glob.glob(out + '/hall[0-9]*.bin'): b = open(f, 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; J = json.loads(b[8:8 + n]); used |= {p[0] for p in J['things'] + J['under']}
    used |= {'reel'}
J, B = {}, b''
def add(d):
    global B; o = len(B); B += d + b'\0' * (-len(d) % 4); return [o, len(d)]
for n in sorted(used):
    d = np.load(f'{WORK}/{n}.npz'); v, no, u, i = d['v'], d['n'], d['u'], d['i']; k = float(np.abs(v).max()); p = np.zeros((len(v), 4), '<i2'); p[:, :3] = np.round(v / k * 32767); q = np.zeros((len(v), 4), 'i1'); q[:, :3] = np.round(no * 127); I = i.astype('<u2') if len(v) < 65536 else i.astype('<u4')
    J[n] = dict(k=k, n=len(v), t=len(i), p=add(p.tobytes()), q=add(q.tobytes()), u=add(np.round(np.clip(u, 0, 1) * 65535).astype('<u2').tobytes()), i=add(I.tobytes()), w=I.dtype.itemsize, c=add(d['tex'].tobytes()), m=add(d['mr'].tobytes()), a=json.loads(str(d['anchors'])))
j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f'{out}/things.bin', 'wb').write(struct.pack('<II', 0x474E4854, len(j)) + j + B); print('PACK', len(J), 'things', (len(j) + len(B)) // 1024, 'KB', sum(q['t'] for q in J.values()) // 3, 'tris')
