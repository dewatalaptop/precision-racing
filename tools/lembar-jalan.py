# Lembar stiker mobil kelas Pemula -> assets/touring/jalan.webp + letak sel & peta kelas warna (assets/raw/sel-jalan.json). python tools/lembar-jalan.py
# Tekstur asli tidak dipakai untuk digambar, hanya untuk mengenali bagian (cat, kaca, lampu). Semua stiker buatan sendiri.
import json, struct, io, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
src = open('tools/lembar-mobil.py', encoding='utf8').read(); exec('from PIL import ImageColor, ImageDraw, ImageFont, ImageOps\n' + src[src.index('F = lambda'):src.index('# ---- Agera RS')])
W, H = 2048, 1024; o = Image.new('RGBA', (W, H), (0, 0, 0, 0)); HITAM = (15, 16, 19, 255); sel = {}
def sel_warna(n, c, x): o.paste(c, (x, 980, x + 40, 1020)); sel[n] = [x + 18, 998, 4]
o.paste(HITAM, (60, 970, 700, 1024)); sel_warna('hitam', HITAM, 80); sel_warna('perak', (196, 200, 206, 255), 140); sel_warna('emas', (150, 112, 58, 255), 200); sel_warna('abu', (70, 73, 80, 255), 260); sel_warna('merah', (206, 16, 24, 255), 320); sel['cat'] = [18, 998, 4]
for i, (n, no, c) in enumerate([('civic', '16', '#d8101c'), ('ft86', '86', '#e05a00'), ('z4', '29', '#1c5bd8'), ('supra', '90', '#d8101c'), ('mx5', '05', '#d8101c'), ('model3', '03', '#1f8f45')]): taruh(o, 'no_' + n, panel(no, 320, 244, c), 14 + i * 338, 14)
taruh(o, 'merek', teksrata('PRECISION', 900, 128, '#ffffff'), 30, 290); taruh(o, 'kaca', teksrata('PRECISION RACING', 1060, 84, '#ffffff', latar=(14, 15, 18, 255)), 960, 290)
taruh(o, 'nuvora', teksrata('NUVORA', 420, 112, '#ffffff', latar=(10, 42, 150, 255)), 30, 450); taruh(o, 's1', teksrata('VOLTARYX', 480, 92, '#ffffff', latar=HITAM), 490, 450); taruh(o, 's2', teksrata('GRIPMONDO', 520, 92, '#ffffff'), 1000, 450); taruh(o, 's3', teksrata('KIRONYX', 440, 92, '#ffffff', latar=HITAM), 1560, 450); taruh(o, 'benderas', bendera(150, 100), 30, 600)
sel['stiker'] = dict(STIK)
def ambil(f, nama):
    b = open(f'assets/raw/jalan/{f}.glb', 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]; m = next(m for m in j['materials'] if m['name'] == nama); v = j['bufferViews'][j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]; q = v.get('byteOffset', 0); return np.asarray(Image.open(io.BytesIO(B[q:q + v['byteLength']])).convert('RGB').resize((512, 512), Image.NEAREST)).astype(int)
# kelas: 0 cat, 1 hitam, 2 gelap/abu, 3 terang, 4 merah, 5 kebiruan gelap
def kelas(a, cat):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx, mn = a.max(2), a.min(2); k = np.where(mx < 26, 1, np.where(mn > 165, 3, 2)); k = np.where((b - r > 5) & (mx < 70), 5, k); k = np.where((r - b > 60) & (r - g > 60), 4, k); return [''.join(map(str, x)) for x in np.where(cat(r, g, b), 0, k)]
sel['kelas'] = {'supra': kelas(ambil('supra-bedoya', 'Texture'), lambda r, g, b: (r > 235) & (g < 20) & (b < 20))}
json.dump(sel, open('assets/raw/sel-jalan.json', 'w')); o.save('assets/touring/jalan.webp', quality=86, method=6); print(os.path.getsize('assets/touring/jalan.webp') // 1024, 'KB'); z = Image.new('RGB', o.size, '#3a7'); z.paste(o, (0, 0), o); z.resize((1024, 512)).save('uji-foto/v43/jalan.png')
