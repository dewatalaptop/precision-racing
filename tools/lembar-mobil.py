# Lembar warna mobil -> assets/touring/agera.webp, f1.webp + letak sel (assets/raw/sel.json). python tools/lembar-mobil.py
# Dasar: tekstur model RongstadJ & Jan Esch (CC BY 4.0). Semua logo merek dan sponsor dihapus, diganti tulisan Precision.
import json, struct, io, numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFont, ImageOps, ImageFilter
def buka(f):
    b = open(f, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]; o = {}
    for m in j['materials']:
        v = j['bufferViews'][j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]; q = v.get('byteOffset', 0); o[m['name']] = Image.open(io.BytesIO(B[q:q + v['byteLength']])).convert('RGB')
    return o
F = lambda px: ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf', px)
def tulis(im, teks, x, y, lebar, tinggi, warna, putar=0, miring=.22):  # x,y = pusat; lembar F1 terbalik tegak
    f = F(160); w = int(f.getlength(teks)) + 80; t = Image.new('L', (w, 220)); ImageDraw.Draw(t).text((40, 0), teks, 255, f); t = t.transform((w, 220), Image.AFFINE, (1, miring, -miring * 110, 0, 1, 0), Image.BICUBIC); t = t.crop(t.getbbox()).resize((lebar, tinggi), Image.LANCZOS)
    t = ImageOps.flip(t).rotate(putar, expand=True, resample=Image.BICUBIC); im.paste(Image.new('RGB', t.size, warna), (int(x - t.width / 2), int(y - t.height / 2)), t)
def teksrata(t, w, h, warna, miring=.2, latar=None, pinggir=None):  # tulisan tegak pas kotak, latar tembus
    f = F(200); L = int(f.getlength(t)) + 160; m = Image.new('L', (L, 300)); ImageDraw.Draw(m).text((80, 10), t, 255, f); m = m.transform(m.size, Image.AFFINE, (1, miring, -miring * 150, 0, 1, 0), Image.BICUBIC); m = m.crop(m.getbbox()); q = min((w - 6) / m.width, (h - 6) / m.height * 1.0); lw, lh = int(min(w - 6, m.width * (h - 6) / m.height)), h - 6; m = m.resize((lw, lh), Image.LANCZOS)
    if not latar and warna == '#ffffff':  # huruf putih di atas cat apa pun: tepi gelap supaya terbaca di corak kuning
        z = Image.new('L', (w, h)); z.paste(m.resize((lw - 6, lh - 6), Image.LANCZOS), ((w - lw) // 2 + 3, 6)); t = z.filter(ImageFilter.MaxFilter(7)); o = Image.new('RGBA', (w, h), (11, 12, 15, 0)); o.paste(Image.merge('RGBA', [Image.new('L', (w, h), c) for c in (11, 12, 15)] + [t])); o.paste((255, 255, 255, 255), (0, 0), z); return o
    o = Image.new('RGBA', (w, h), latar or (*ImageColor.getrgb(warna)[:3], 0)); o.paste(Image.new('RGBA', m.size, warna), ((w - lw) // 2, 3), m) if latar else o.paste(Image.merge('RGBA', [Image.new('L', m.size, c) for c in ImageColor.getrgb(warna)[:3]] + [m]), ((w - lw) // 2, 3)); return o
def panel(no, w, h, aksen='#d8101c'):  # papan nomor balap: pelat putih bersudut, garis aksen
    o = Image.new('RGBA', (w * 4, h * 4), (0, 0, 0, 0)); d = ImageDraw.Draw(o); d.rounded_rectangle((2, 2, w * 4 - 3, h * 4 - 3), 44, '#0b0c0f'); d.rounded_rectangle((16, 16, w * 4 - 17, h * 4 - 17), 32, '#fbfbf8'); d.rectangle((16, h * 4 - 92, w * 4 - 17, h * 4 - 48), aksen); d.rectangle((16, h * 4 - 48, w * 4 - 17, h * 4 - 36), '#0b0c0f'); f = F(int(h * 2.9)); d.text((w * 2, h * 1.66), no, '#0b0c0f', f, anchor='mm'); return o.resize((w, h), Image.LANCZOS)
def bendera(w, h): o = Image.new('RGBA', (w, h), '#f6f6f6'); ImageDraw.Draw(o).rectangle((0, 0, w, h // 2 - 1), '#d8101c'); return o
STIK = {}
def taruh(lembar, nama, im, x, y): lembar.paste(im, (x, y)); STIK[nama] = [x, y, im.width, im.height]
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
sel['BackBrakeCaliper'] = sel['FrontBrakeCaliper']
# cat merah dijadikan tembus: warnanya dihitung game (pola() di gl.js), jadi satu lembar cukup untuk semua warna
a = np.asarray(o).astype(np.float32); c = np.clip((a[..., 0] - np.maximum(a[..., 1], a[..., 2])) / 200, 0, 1); c[c < .06] = 0; c[c > .95] = 1
for n in ('TaillightDetail', 'FrontBrakeCaliper'): x, y, w = sel[n]; c[y:y + w, x:x + w] = 0
al = 1 - c; b = np.clip((a - c[..., None] * np.array([214, 10, 18])) / np.maximum(al, .04)[..., None], 0, 255); o = Image.fromarray(np.dstack([b, al * 255]).astype(np.uint8), 'RGBA')
HITAM = (15, 16, 19, 255); o.paste(HITAM, (256, 768, 1280, 1024)); sel['hitam'] = [262, 774, 4]; o.paste((0, 0, 0, 0), (276, 768, 300, 792)); sel['cat'] = [286, 778, 4]
for n in ('RearDiffuse', 'RearWings', 'FrontAirVent', 'BackAirVent'): sel[n] = sel['hitam']
taruh(o, 'panel', panel('12', 176, 136), 260, 884); taruh(o, 'merek', teksrata('PRECISION', 420, 60, '#ffffff', latar=HITAM), 440, 772); taruh(o, 'merekg', teksrata('PRECISION', 420, 60, '#ffffff', latar=HITAM), 440, 836)
taruh(o, 'kaca', teksrata('PRECISION RACING', 560, 46, '#ffffff', latar=(14, 15, 18, 255)), 440, 900); taruh(o, 's1', teksrata('NUVORA', 190, 52, '#ffffff', latar=(10, 42, 150, 255)), 870, 772); taruh(o, 's2', teksrata('VOLTARYX', 200, 40, '#ffffff', latar=HITAM), 1070, 772); taruh(o, 's3', teksrata('GRIPMONDO', 230, 40, '#ffffff'), 870, 832); taruh(o, 's4', teksrata('KIRONYX', 260, 44, '#ffffff'), 440, 956); taruh(o, 'benderas', bendera(60, 40), 1110, 832)
sel['stiker'] = dict(STIK); json.dump(sel, open('assets/raw/sel.json', 'w')); o.save('assets/touring/agera.webp', quality=86, method=6); STIK.clear()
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
im = Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.MedianFilter(3)); a = np.asarray(im).astype(np.float32)
# cat biru & kuning -> tembus (pola tim dihitung game); pelek jadi grafit; bagian karbon diberi anyaman halus
nv = np.abs(a - np.array(NAVY)).max(2) < 14; ku = np.abs(a - np.array(KUNING)).max(2) < 40; al = np.where(nv | ku, 0., 1.); al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6))) / 255.
a[pelek] = a[pelek] * .40 + np.array([2, 3, 6]); kb = np.abs(a - np.array([30, 31, 35])).max(2) < 5; py, px = np.mgrid[0:1024, 0:1024]; any_ = ((px // 3 + py // 3) % 4 < 2); a[kb] = np.where(any_[kb][:, None], [37, 38, 42], [23, 24, 27])
o = Image.new('RGBA', (2048, 1024), (0, 0, 0, 0)); o.paste(Image.fromarray(np.dstack([a, al * 255]).astype(np.uint8), 'RGBA'), (0, 0)); sel = {'cat': [1030, 6, 4]}; o.paste((16, 17, 20, 255), (1040, 0, 1064, 24)); sel['hitam'] = [1050, 10, 4]
taruh(o, 'merek', teksrata('PRECISION', 640, 104, '#ffffff'), 1070, 4); taruh(o, 'merekm', teksrata('PRECISION', 640, 104, '#ff2433'), 1070, 114); taruh(o, 'sayap', teksrata('PRECISION RACING', 900, 90, '#ffffff'), 1070, 224)
taruh(o, 'no', teksrata('7', 180, 200, '#ffffff', .12), 1030, 320); taruh(o, 'nob', teksrata('7', 180, 200, '#ff2433', .12), 1216, 320)
taruh(o, 's1', teksrata('NUVORA', 300, 76, '#0b1230'), 1404, 320); taruh(o, 's2', teksrata('VOLTARYX', 330, 60, '#ffffff'), 1404, 400); taruh(o, 's3', teksrata('GRIPMONDO', 330, 56, '#ffffff'), 1404, 464); taruh(o, 's4', teksrata('TORQUENZA', 300, 60, '#ffffff'), 1740, 400); taruh(o, 's5', teksrata('KIRONYX', 300, 56, '#ffc708'), 1740, 464); taruh(o, 'benderas', bendera(96, 64), 1720, 320); taruh(o, 'moto', teksrata('RC RACING SIMULATOR', 560, 40, '#ffffff'), 1404, 530)
# dinding ban: huruf melingkar + busur merah, digambar 4x lalu dikecilkan
W = 1360; t = Image.new('RGBA', (W, W), (19, 19, 20, 255)); d = ImageDraw.Draw(t); c = W / 2; R = c * .985
for p0, p1 in ((-38, 38), (142, 218)): d.arc((c - R * .84, c - R * .84, c + R * .84, c + R * .84), p0, p1, '#f01c2c', int(R * .07))
d.ellipse((c - R * .70, c - R * .70, c + R * .70, c + R * .70), outline='#f01c2c', width=int(R * .022)); f = F(int(R * .17))
for kata, tengah, arah in (('PRECISION', -90, 1), ('PRECISION', 90, 1)):
    lebar = [f.getlength(h) for h in kata]; tot = sum(lebar) + 14 * (len(kata) - 1); s0 = -tot / 2
    for h, l in zip(kata, lebar): sud = tengah + (s0 + l / 2) / (R * .79) * 57.3; s0 += l + 14; g = Image.new('RGBA', (300, 300), (255, 255, 255, 0)); ImageDraw.Draw(g).text((150, 150), h, '#f4f4f4', f, anchor='mm'); g = g.rotate(-sud - 90, resample=Image.BICUBIC); x, y = c + np.cos(sud / 57.3) * R * .79, c + np.sin(sud / 57.3) * R * .79; t.alpha_composite(g, (int(x - 150), int(y - 150)))
taruh(o, 'ban', t.resize((340, 340), Image.LANCZOS), 1030, 580)
# helm: u keliling (tengah = depan), v atas ke bawah
w, h = 512, 256; q = Image.new('RGBA', (w * 2, h * 2), '#f4f5f7'); d = ImageDraw.Draw(q); d.rectangle((0, 0, 1024, 60), '#d8101c'); d.rectangle((0, 60, 1024, 76), '#0b1230'); d.polygon([(0, 330), (300, 200), (0, 200)], '#d8101c'); d.polygon([(1024, 330), (724, 200), (1024, 200)], '#d8101c'); d.rectangle((0, 350, 1024, 366), '#ffc708'); d.rectangle((0, 366, 1024, 512), '#0b1230'); d.rounded_rectangle((300, 176, 724, 300), 40, '#0b0d12'); d.rounded_rectangle((316, 186, 708, 214), 14, '#33405e'); d.text((512, 334), 'PRECISION', '#0b1230', F(34), anchor='mm'); d.text((512, 122), '7', '#ffc708', F(80), anchor='mm')
taruh(o, 'helm', q.resize((w, h), Image.LANCZOS), 1390, 580); sel['stiker'] = dict(STIK); json.dump(sel, open('assets/raw/sel-f1.json', 'w')); im = o; im.save('assets/touring/f1.webp', quality=88, method=6)
import os; print([os.path.getsize('assets/touring/' + f) // 1024 for f in ('agera.webp', 'f1.webp')], 'KB')
z = Image.new('RGB', (1500, 1510), '#3a7'); [z.paste(q := Image.open(f'assets/touring/{n}.webp').convert('RGBA').resize((1500, 750)), (0, y), q) for n, y in (('agera', 0), ('f1', 760))]; z.save('uji-foto/a.png')
