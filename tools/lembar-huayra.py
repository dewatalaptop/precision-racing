# Lembar warna Huayra R -> assets/touring/huayra.webp + letak sel (assets/raw/sel-huayra.json). python tools/lembar-huayra.py
# Dasar: tekstur "Pagani Huaryra" karya unleasharun (CC BY 4.0). Cat perak dijadikan tembus (warnanya dihitung pola() di gl.js); logo merek dibuang.
import json, struct, io, re, numpy as np
from PIL import Image, ImageFilter
src = open('tools/lembar-mobil.py', encoding='utf8').read(); exec('from PIL import ImageColor, ImageDraw, ImageFont, ImageOps\n' + src[src.index('F = lambda'):src.index('# ---- Agera RS')])   # pembuat stiker yang sama
b = open('assets/raw/huayra/unleasharun-ccby.glb', 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]
def ambil(nama):
    m = next(m for m in j['materials'] if m['name'] == nama); v = j['bufferViews'][j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]; q = v.get('byteOffset', 0); return Image.open(io.BytesIO(B[q:q + v['byteLength']])).convert('RGB')
o = Image.new('RGBA', (2048, 1024), (15, 16, 19, 255)); sel = {}; kelas = {}   # kelas: peta 128x128 untuk memilah segitiga ban/pelek/kaliper dan lampu
for nama, x, y, w in (('mainbody', 0, 0, 1024), ('main_body1', 1024, 0, 512), ('tyres', 1536, 0, 512), ('window', 1024, 512, 256), ('back', 1280, 512, 256), ('rearviewmirror', 1536, 512, 128), ('backlight', 1664, 512, 128)):
    a = np.asarray(ambil(nama)).astype(np.float32); mx, mn = a.max(2), a.min(2); al = np.ones(mx.shape, np.float32); c = np.zeros_like(a) + (17, 18, 21)
    if nama in ('tyres', 'backlight'): kelas[nama] = np.where(mx - mn > 60, 2, np.where(mx > 120, 1, 0))[4::8, 4::8].astype(int).tolist()
    abu = (mx - mn < 26); cat = abu & (mx > 186)
    if nama in ('mainbody', 'main_body1', 'rearviewmirror', 'backlight'):
        al[cat] = 0; c[abu & (mx > 60) & (mx <= 186)] = (9, 11, 14)                          # kaca & lensa
        if nama == 'rearviewmirror': al[mn > 252] = 1; c[mn > 252] = (120, 128, 138)          # cermin
        if nama == 'backlight': c[a[..., 0] - a[..., 2] > 60] = (190, 12, 20)
    elif nama == 'tyres': c[abu & (mx > 120)] = (58, 60, 65); c[(mx - mn) > 60] = (214, 164, 8)
    elif nama == 'window': c[mx > 60] = (9, 11, 14)
    elif nama == 'back': c[abu & (mx > 120)] = (150, 146, 140)
    al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).resize((w, w), Image.LANCZOS)); c = np.asarray(Image.fromarray(c.astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).resize((w, w), Image.LANCZOS))
    o.paste(Image.fromarray(np.dstack([c, al]), 'RGBA'), (x, y)); sel[nama] = [x, y, w]
HITAM = (15, 16, 19, 255); o.paste(HITAM, (1792, 512, 2048, 1024)); o.paste(HITAM, (1024, 768, 2048, 1024)); sel['hitam'] = [1800, 520, 4]; o.paste((0, 0, 0, 0), (1816, 512, 1840, 536)); sel['cat'] = [1826, 522, 4]
taruh(o, 'panel', panel('20', 176, 136, '#1c5bd8'), 1848, 516); taruh(o, 'merek', teksrata('PRECISION', 440, 62, '#ffffff', latar=HITAM), 1030, 772); taruh(o, 'merekt', teksrata('PRECISION', 440, 62, '#ffffff'), 1030, 840)
taruh(o, 'kaca', teksrata('PRECISION RACING', 560, 46, '#ffffff', latar=(14, 15, 18, 255)), 1480, 772); taruh(o, 's1', teksrata('3S LIPO', 190, 52, '#ffffff', latar=(200, 16, 28, 255)), 1480, 824); taruh(o, 's2', teksrata('BAN SPONS', 200, 40, '#ffffff', latar=HITAM), 1680, 824); taruh(o, 's3', teksrata('OLI PEREDAM', 230, 40, '#ffffff'), 1480, 884); taruh(o, 's4', teksrata('GARIS BALAP', 260, 44, '#ffffff'), 1720, 884); taruh(o, 's5', teksrata('TANAH AIR', 240, 48, '#ffffff', latar=(20, 70, 190, 255)), 1480, 934)
taruh(o, 'benderas', bendera(60, 40), 1890, 824); taruh(o, 'no', teksrata('20', 170, 110, '#ffffff', .12), 1030, 908)
sel['stiker'] = dict(STIK); sel['kelas'] = kelas; json.dump(sel, open('assets/raw/sel-huayra.json', 'w')); o.save('assets/touring/huayra.webp', quality=86, method=6)
import os; print(os.path.getsize('assets/touring/huayra.webp') // 1024, 'KB'); z = Image.new('RGB', o.size, '#3a7'); z.paste(o, (0, 0), o); z.save('uji-foto/a.png')
