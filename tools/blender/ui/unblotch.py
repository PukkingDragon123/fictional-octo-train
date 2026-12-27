"""
Takes the camouflage out of a craft model's picture: patches of a slightly different grey on steel and enamel become one clean
tone again, while lines, rivets, labels, worn edges and all wood grain stay.    python unblotch.py <model.glb> ...
"""
import sys, io, json, struct
import numpy as np
from PIL import Image, ImageFilter
def clean(im, pale=False):   # pale: leave light tiles and china alone
    a = np.asarray(im.convert('RGB')).astype(np.float32); hi, lo = a.max(2), a.min(2); sat = (hi - lo) / np.maximum(hi, 1); r, b = a[..., 0], a[..., 2]
    cool = (b >= r - 10) & (sat < .62) & (hi > 26)                                  # steel, blue and grey enamel: never wood, brass or paper
    med = np.asarray(im.convert('RGB').filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MedianFilter(9))).astype(np.float32); d = np.abs(a - med).max(2)
    k = np.clip((46 - d) / 16, 0, 1) * cool * (np.clip((185 - hi) / 20, 0, 1) if pale else 1); out = a + (med - a) * (k * .88)[..., None]
    # and the wide patches, on what is broad enough to have them
    w, h = im.size; q = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).resize((w // 4, h // 4), Image.BOX); [q := q.filter(ImageFilter.MedianFilter(13)) for _ in range(3)]; wide = np.asarray(q.resize((w, h), Image.BILINEAR)).astype(np.float32); d2 = np.abs(out - wide).max(2); out += (wide - out) * (np.clip((40 - d2) / 12, 0, 1) * cool * np.clip((165 - hi) / 20, 0, 1) * .85)[..., None]; return Image.fromarray(np.clip(out + .5, 0, 255).astype(np.uint8)), float(k.mean())
for f in sys.argv[1:]:
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]; parts = []
    for i, v in enumerate(J['bufferViews']):
        q = B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        for im in J.get('images', []):
            if im.get('bufferView') == i:
                src = Image.open(io.BytesIO(q)); o, k = clean(src, 'exam' in f); s = io.BytesIO()
                if im['mimeType'] == 'image/webp': o.save(s, 'WEBP', lossless=True)
                else: o.save(s, 'PNG', optimize=True)
                q = s.getvalue(); print(f, src.size, im['mimeType'], 'cleaned %.2f' % k)
        parts.append(q)
    B = b''
    for v, q in zip(J['bufferViews'], parts): v['byteOffset'] = len(B); v['byteLength'] = len(q); B += q + b'\0' * (-len(q) % 4)
    J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + B)
