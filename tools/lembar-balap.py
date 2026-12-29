# Lembar stiker bersama Ford GT & 911 GT3 RS -> assets/touring/balap.webp + letak sel (assets/raw/sel-balap.json), dan peta kelas warna Ford GT. python tools/lembar-balap.py
# Bodi kedua mobil tidak memakai tekstur asli: warnanya dihitung pola() di gl.js. Lembar ini hanya berisi stiker buatan sendiri, latar tembus.
import json, struct, io, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
src = open('tools/lembar-mobil.py', encoding='utf8').read(); exec('from PIL import ImageColor, ImageDraw, ImageFont, ImageOps\n' + src[src.index('F = lambda'):src.index('# ---- Agera RS')])
W, H = 2048, 1024; o = Image.new('RGBA', (W, H), (0, 0, 0, 0)); HITAM = (15, 16, 19, 255); sel = {}
def sel_warna(n, c, x): o.paste(c, (x, 980, x + 40, 1020)); sel[n] = [x + 18, 998, 4]
o.paste(HITAM, (60, 970, 700, 1024)); sel_warna('hitam', HITAM, 80); sel_warna('perak', (196, 200, 206, 255), 140); sel_warna('emas', (150, 112, 58, 255), 200); sel_warna('kuning', (236, 190, 8, 255), 260); sel_warna('merah', (206, 16, 24, 255), 320); sel_warna('abu', (70, 73, 80, 255), 380); sel['cat'] = [18, 998, 4]
q = Image.new('RGBA', (320, 320), (52, 55, 60, 255)); ImageDraw.Draw(q).polygon([(160 + 140 * np.cos(np.pi / 3 * i), 160 + 140 * np.sin(np.pi / 3 * i)) for i in range(6)], (7, 8, 10, 255)); o.paste(q.resize((80, 80), Image.LANCZOS), (560, 935)); sel['jaring'] = [566, 941, 68]
def bulat(no, w):   # papan nomor bundar gaya balap ketahanan klasik
    q = Image.new('RGBA', (w * 4, w * 4), (0, 0, 0, 0)); d = ImageDraw.Draw(q); d.ellipse((4, 4, w * 4 - 5, w * 4 - 5), '#0b0c0f'); d.ellipse((26, 26, w * 4 - 27, w * 4 - 27), '#fbfbf8'); d.text((w * 2, w * 1.98), no, '#0b0c0f', F(int(w * 2.1)), anchor='mm'); return q.resize((w, w), Image.LANCZOS)
taruh(o, 'bulat', bulat('66', 280), 40, 10); taruh(o, 'panel', panel('92', 330, 250, '#1c5bd8'), 340, 20)
taruh(o, 'merek', teksrata('PRECISION', 900, 128, '#ffffff'), 700, 10); taruh(o, 'merekh', teksrata('PRECISION', 900, 128, '#0b0c0f'), 700, 150); taruh(o, 'merekg', teksrata('PRECISION', 860, 112, '#ffffff', latar=HITAM), 40, 320)
taruh(o, 'kaca', teksrata('PRECISION RACING', 1080, 84, '#ffffff', latar=(14, 15, 18, 255)), 920, 320)
taruh(o, 'nuvora', teksrata('NUVORA', 420, 112, '#ffffff', latar=(10, 42, 150, 255)), 40, 450); taruh(o, 's1', teksrata('VOLTARYX', 480, 92, '#ffffff', latar=HITAM), 500, 450); taruh(o, 's2', teksrata('GRIPMONDO', 520, 92, '#ffffff'), 1000, 450); taruh(o, 's3', teksrata('KIRONYX', 440, 92, '#ffffff', latar=HITAM), 1540, 450)
taruh(o, 's4', teksrata('TORQUENZA', 520, 92, '#ffffff'), 40, 580); taruh(o, 'no66', teksrata('66', 260, 170, '#ffffff', .12), 600, 560); taruh(o, 'no92', teksrata('92', 260, 170, '#ffffff', .12), 880, 560); taruh(o, 'benderas', bendera(150, 100), 1160, 570)
sel['stiker'] = dict(STIK)
b = open('assets/raw/fordgt/nikhil-ccby.glb', 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]
def ambil(nama):
    m = next(m for m in j['materials'] if m['name'] == nama); v = j['bufferViews'][j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]; q = v.get('byteOffset', 0); return np.asarray(Image.open(io.BytesIO(B[q:q + v['byteLength']])).convert('RGB')).astype(int)
kelas = {}
for n in ('Body1', 'B_Lights'):   # 0 merah = cat, 1 hitam pekat, 2 gelap, 3 terang
    a = ambil(n); mx, mn = a.max(2), a.min(2); k = np.where(a[..., 0] - a[..., 2] > 70, 0, np.where(mx < 8, 1, np.where(mx < 70, 2, 3))); kelas[n] = [''.join(map(str, r)) for r in k[::2, ::2]]
sel['kelas'] = kelas; json.dump(sel, open('assets/raw/sel-balap.json', 'w')); o.save('assets/touring/balap.webp', quality=88, method=6); print(os.path.getsize('assets/touring/balap.webp') // 1024, 'KB'); z = Image.new('RGB', o.size, '#3a7'); z.paste(o, (0, 0), o); z.save('uji-foto/a.png')
