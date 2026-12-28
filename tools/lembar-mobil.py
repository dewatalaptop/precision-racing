# Lembar warna mobil -> assets/touring/agera.webp, f1.webp + letak sel (assets/raw/sel.json). python tools/lembar-mobil.py
# Dasar: tekstur model RongstadJ & Jan Esch (CC BY 4.0). Semua logo merek dan sponsor dihapus, diganti tulisan Precision.
import json, struct, io, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter
def buka(f):
    b = open(f, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]; o = {}
    for m in j['materials']:
        v = j['bufferViews'][j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]; q = v.get('byteOffset', 0); o[m['name']] = Image.open(io.BytesIO(B[q:q + v['byteLength']])).convert('RGB')
    return o
F = lambda px: ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf', px)
def tulis(im, teks, x, y, lebar, tinggi, warna, putar=0, miring=.22):  # x,y = pusat; lembar F1 terbalik tegak
    f = F(160); w = int(f.getlength(teks)) + 80; t = Image.new('L', (w, 220)); ImageDraw.Draw(t).text((40, 0), teks, 255, f); t = t.transform((w, 220), Image.AFFINE, (1, miring, -miring * 110, 0, 1, 0), Image.BICUBIC); t = t.crop(t.getbbox()).resize((lebar, tinggi), Image.LANCZOS)
    t = ImageOps.flip(t).rotate(putar, expand=True, resample=Image.BICUBIC); im.paste(Image.new('RGB', t.size, warna), (int(x - t.width / 2), int(y - t.height / 2)), t)
# ---- Agera RS: 35 bahan -> satu lembar 2048x1024
A = buka('assets/raw/agera/rongstadj-ccby.glb'); besar = ['BackHalf', 'Hood', 'Door', 'FrontBumper']; kecil = ['Roof', 'BackMiddle', 'BackBumper', 'FrontSplitterLarge', 'FrontSplitter', 'Spoiler', 'Mirror', 'Headlight', 'TaillightDetail', 'RearDiffuse', 'RearWings', 'FrontAirVent', 'BackAirVent', 'FrontRim', 'BackRim', 'FrontBrakeCaliper']
o = Image.new('RGB', (2048, 1024)); sel = {}
def rapi(n):
    a = np.asarray(A['Mat_' + n]).astype(np.float32); s = 1024 / 595
    if n == 'BackHalf': a[int(525 * s):, int(25 * s):int(58 * s)] = 16; a[int(520 * s):, int(200 * s):int(240 * s)] = 16
    if n == 'FrontBrakeCaliper': a[250:620, 70:160] = (221, 0, 0)
    mx, mn = a.max(2), a.min(2); abu = mx - mn < 14; b = a.copy()
    b[(mx < 48)] = (17, 18, 21)                                   # serat karbon -> karbon rata: pola sehalus itu hanya berkedip di layar ponsel
    b[abu & (mx >= 78) & (mx < 104)] = (9, 11, 14)                # kaca
    b[(a[..., 0] > 170) & (mn < 40)] = (214, 10, 18); im = Image.fromarray(b.astype(np.uint8)); return im.filter(ImageFilter.MedianFilter(5))
for i, n in enumerate(besar): o.paste(rapi(n).resize((512, 512), Image.LANCZOS), (i * 512, 0)); sel[n] = [i * 512, 0, 512]
for i, n in enumerate(kecil): x, y = i % 8 * 256, 512 + i // 8 * 256; o.paste(rapi(n).resize((256, 256), Image.LANCZOS), (x, y)); sel[n] = [x, y, 256]
sel['BackBrakeCaliper'] = sel['FrontBrakeCaliper']; json.dump(sel, open('assets/raw/sel.json', 'w')); o.save('assets/touring/agera.webp', quality=84, method=6)
# ---- F1: satu lembar 1024, letak ditulis dalam skala 1400
im = buka('assets/raw/f1/janesch-ccby.glb')['Formula_1_Car']; k = 1024 / 1400; a = np.asarray(im).astype(np.int32).copy(); NAVY, KUNING, MERAH = (3, 9, 34), (255, 199, 8), (222, 8, 26)
kotak = lambda x0, y0, x1, y1, c: a.__setitem__((slice(int(y0 * k), int(y1 * k)), slice(int(x0 * k), int(x1 * k))), c)
r, g, b = a[..., 0], a[..., 1], a[..., 2]; navy = (r < 30) & (g < 30) & (b > 14) & (b - r > 8); kun = (r > 235) & (g > 180) & (b < 60); abu = (abs(r - g) < 7) & (abs(g - b) < 7) & (r > 60) & (r < 100); hitam = (r < 34) & (g < 34) & (b < 34) & ~navy
bersih = lambda m: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(9))) > 127
abu &= bersih(abu); hitam &= bersih(hitam)
yy, xx = np.mgrid[0:1024, 0:1024] / k; ban = (xx > 1115) & (yy < 590); pelek = ((xx > 555) & (xx < 1145) & (yy < 595) & (r > 120) & (abs(r - b) < 40)) | ((xx < 700) & (yy > 1175) & (r > 120) & (abs(r - b) < 30) & (xx > 495)) | ((xx > 1215) & (yy > 890) & (yy < 1080)); kayu = (xx < 200) & (yy > 190) & (yy < 490)
a[navy] = NAVY; aman = navy | kun | abu | hitam | pelek | kayu
# banteng & logo besar: latar dibersihkan dulu
for q in [(812, 895, 935, 1040), (840, 1275, 960, 1400), (610, 672, 705, 722), (755, 780, 880, 850), (755, 895, 880, 925), (1060, 1010, 1210, 1095), (1205, 1300, 1320, 1400), (625, 915, 715, 995), (535, 1060, 625, 1140), (420, 745, 585, 1030)]: kotak(*q, NAVY); aman[int(q[1] * k):int(q[3] * k), int(q[0] * k):int(q[2] * k)] = True
kotak(935, 930, 985, 1008, KUNING); kotak(960, 1310, 1070, 1390, KUNING); aman[int(930 * k):int(1008 * k), int(935 * k):int(985 * k)] = True; aman[int(1310 * k):int(1390 * k), int(960 * k):int(1070 * k)] = True
# hidung: kuning di atas, biru di bawah garis 570
hid = (xx > 755) & (xx < 885) & (yy > 485) & (yy < 615); a[hid & (yy < 568) & ~abu] = KUNING; a[hid & (yy >= 568) & ~abu] = NAVY; aman |= hid
# ban: hapus tulisan, sisakan cincin merah
for cy in (78, 222, 352, 490): d = np.hypot(xx - 1180, yy - cy); a[(d < 72)] = (22, 22, 23); a[(d > 48) & (d < 53)] = (225, 40, 44)
aman |= ban
while not aman.all():                                            # isi dari tetangga terdekat, melebar satu piksel tiap langkah
    for sb, g in ((0, 1), (0, -1), (1, 1), (1, -1)): m = np.roll(aman, g, sb) & ~aman; a[m] = np.roll(a, g, sb)[m]; aman = aman | m
a[abu & ~pelek] = (30, 31, 35)                                   # serat karbon
im = Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.MedianFilter(3)); P = lambda t, x, y, w, h, c, p=0: tulis(im, t, x * k, y * k, int(w * k), int(h * k), c, p)
P('PRECISION', 880, 1112, 175, 48, MERAH, 173); P('PRECISION', 975, 1200, 175, 48, MERAH, 6); P('PRECISION', 185, 1250, 320, 62, MERAH, 180)
P('7', 820, 708, 40, 36, '#ffffff'); P('7', 800, 975, 60, 56, '#ffffff', 180); P('7', 872, 1332, 60, 56, '#ffffff'); P('PRECISION', 500, 800, 150, 34, '#ffffff'); P('PRECISION', 520, 970, 150, 34, '#ffffff', 180)
im.save('assets/touring/f1.webp', quality=88, method=6)
import os; print([os.path.getsize('assets/touring/' + f) // 1024 for f in ('agera.webp', 'f1.webp')], 'KB')
z = Image.new('RGB', (1500, 1650)); z.paste(o.resize((1500, 750)), (0, 0)); z.paste(im.resize((900, 900)), (0, 750)); z.save('uji-foto/a.png')
