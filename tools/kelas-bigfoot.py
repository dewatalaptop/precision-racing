# python -I tools/kelas-bigfoot.py : warna tekstur monster truck karya Rysky (CC BY 4.0) -> peta kelas bahan 256x256 (assets/raw/sel-bigfoot.json) untuk memilah segitiga. 0 cat, 4 gelap, 5 krom, 6 lampu
import json, struct, io, numpy as np
from PIL import Image, ImageFilter
b = open('assets/raw/bigfoot/bigfoot.glb', 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]; o = {}
for m in j['materials']:
    n = m['name'].split('_')[2]; v = j['bufferViews'][j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]; q = v.get('byteOffset', 0)
    a = np.asarray(Image.open(io.BytesIO(B[q:q + v['byteLength']])).convert('RGB').filter(ImageFilter.MedianFilter(3)).resize((256, 256), Image.BOX)).astype(int); r, g, bl = a[..., 0], a[..., 1], a[..., 2]; mx, mn = a.max(2), a.min(2)
    k = np.full(r.shape, 4); k[(mx > 92) & (mx - mn < 60)] = 5; k[(mn > 170) & (r > bl + 14)] = 6; k[(r - g > 45) & (r - bl > 45) & (r > 75)] = 0; k[(r - bl > 60) & (g > .5 * r) & (r < 215)] = 4; o[n] = k.tolist(); print(n, np.bincount(k.ravel(), minlength=7))
json.dump(o, open('assets/raw/sel-bigfoot.json', 'w'))
