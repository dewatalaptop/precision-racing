# Suasana trek Pantai, Kawah, Malam, Sakura (v39): langit 360 derajat, cahaya, permukaan, dan atlas daun.
# Awan berasal dari foto langit CC0 Poly Haven (assets/raw/sky_drift.hdr); laut, gunung, kota, dan pohon latar digambar di sini.
#   python tools/aset-suasana.py [pantai kawah malam sakura daun]
import sys, os, json, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H0 = 4096, 2048; H = int(H0 * 101.25 / 180)
src = open('tools/aset.py', encoding='utf8').read(); G = {}; exec(src[:src.index("H=hdr(R+'sky.hdr')")], G)
aces = lambda x: np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1) ** (1 / 2.2)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
C = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32) ** 2.2
az = ((np.arange(W) + .5) / W * 360 - 180).astype(np.float32); el = (90 - (np.arange(H) + .5) / H0 * 180).astype(np.float32); EL = el[:, None]
def der(n, seed):   # derau 1D melingkar 0..1 dengan n puncak keliling
    r = np.random.RandomState(seed).rand(n); u = np.arange(W) / W * n; i = u.astype(int); f = u - i; f = f * f * (3 - 2 * f); return r[i % n] * (1 - f) + r[(i + 1) % n] * f
def punggung(seed, dasar, tinggi, n=9, kasar=.55, okt=8): 
    h = np.zeros(W); a = 1; t = 0
    for o in range(okt): v = der(n * 2 ** o, seed + o); h += a * (1 - abs(v * 2 - 1) if o else v); t += a; a *= kasar
    return dasar + tinggi * h / t
def kabur(a, r): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
def derau2(nx, ny, seed, okt=5):   # derau 2D melingkar mendatar
    o = np.zeros((H, W), np.float32); a = 1; t = 0
    for q in range(okt):
        r = np.random.RandomState(seed + q).rand(ny * 2 ** q + 1, nx * 2 ** q).astype(np.float32); r = np.hstack([r, r[:, :1]]); u = np.arange(W) / W * nx * 2 ** q; v = np.arange(H) / H * ny * 2 ** q; i = u.astype(int); j = v.astype(int); f = (u - i).astype(np.float32); g = (v - j).astype(np.float32)[:, None]; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g)
        A = r[j][:, i] * (1 - f) + r[j][:, i + 1] * f; B = r[j + 1][:, i] * (1 - f) + r[j + 1][:, i + 1] * f; o += a * (A * (1 - g) + B * g); t += a; a *= .5
    return o / t
def awan(putar):   # terang awan foto dibanding rata-rata di ketinggian yang sama: 1 = langit polos
    f = 'uji-foto/k/awan.npy'
    if not os.path.exists(f): q = G['hdr']('assets/raw/sky_drift.hdr'); np.save(f, (q @ np.array([.21, .72, .07], np.float32))[:H].astype(np.float32))
    L = np.log(np.maximum(np.load(f), 1e-4)); b = int(H0 * (90 - 11) / 180); L[b:] = L[b - 1:b]; k = np.asarray(Image.fromarray(L).resize((64, 18), Image.BOX)); k = np.hstack([k[:, -8:], k, k[:, :8]]); k = np.asarray(Image.fromarray(k).resize((W + W // 4, H), Image.BICUBIC))[:, W // 8:W // 8 + W]
    return np.roll(np.clip(L - k, -1.2, 1.2), int(putar / 360 * W), 1) * ss(11, 19, EL)
def gradasi(titik):   # [(elevasi, warna)]
    e = [t[0] for t in titik][::-1]; c = np.array([C(t[1]) for t in titik][::-1]); return np.stack([np.interp(el, e, c[:, i]) for i in range(3)], -1)[:, None].repeat(W, 1).astype(np.float32)
def sudut(a0, e0): r = np.radians; d = np.cos(r(EL)) * np.cos(r(e0)) * np.cos(r(az[None] - a0)) + np.sin(r(EL)) * np.sin(r(e0)); return np.degrees(np.arccos(np.clip(d, -1, 1))).astype(np.float32)
def tutup(I, puncak, warna, kabut=None, kd=3., lembut=.05):   # lapisan gunung: di bawah garis puncak, memudar ke warna kabut di kaki
    m = ss(lembut, -lembut, EL - puncak[None])[..., None]; c = warna if getattr(warna, 'ndim', 1) == 3 else np.broadcast_to(warna, (H, W, 3))
    if kabut is not None: f = ss(kd, -.2, EL)[..., None]; c = c * (1 - f) + kabut * f
    return I * (1 - m) + c * m
def arah(a, e): a, e = np.radians(a), np.radians(e); return [float(np.cos(e) * np.cos(a)), float(np.sin(e)), float(np.cos(e) * np.sin(a))]
def simpan(nama, I, sun, sunE, amb, tanah, asli=None, mutu=80):
    O = f'assets/{nama}/'; os.makedirs(O, exist_ok=True); T = aces(I * 1.0); g = np.random.RandomState(1).normal(0, .0035, T.shape[:2])[..., None]; Image.fromarray((np.clip(T + g, 0, 1) * 255 + .5).astype(np.uint8)).save(O + 'langit.webp', quality=mutu, method=6)
    P = np.zeros((H0, W, 3), np.float32); P[:H] = I; P[H:] = np.asarray(tanah, np.float32); P = np.minimum(P, 5); s = P.reshape(256, 8, 512, 8, 3).mean((1, 3)); Image.fromarray((np.sqrt(np.clip(s / 6, 0, 1)) * 255).astype(np.uint8)).save(O + 'env.webp', quality=90, method=6)
    th = (np.arange(256) + .5) / 256 * np.pi; ph = ((np.arange(512) + .5) / 512 - .5) * 2 * np.pi; dO = (np.pi / 256) * (2 * np.pi / 512) * np.sin(th)[:, None]; x = np.sin(th)[:, None] * np.cos(ph)[None]; z = np.sin(th)[:, None] * np.sin(ph)[None]; y = np.repeat(np.cos(th)[:, None], 512, 1)
    B = [.282095 + 0 * x, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]; A = [np.pi] + [2 * np.pi / 3] * 3 + [np.pi / 4] * 5
    sh = [((s * (b * dO)[..., None]).sum((0, 1)) * a / np.pi) for b, a in zip(B, A)]; up = float((sh[0] * .282095 + sh[1] * .488603).mean()); k = amb / up
    json.dump(dict(sun=arah(*sun), sunE=[float(v) for v in sunE], sh=[[float(v * k) for v in q] for q in sh], **(asli or {})), open(O + 'cahaya.json', 'w')); print(nama, 'langit', os.path.getsize(O + 'langit.webp') // 1024, 'KB env', os.path.getsize(O + 'env.webp') // 1024, 'KB')
def muka(n, out, warna=(1, 1, 1), jenuh=1., s=1024, q=74, normal=True, kontras=1.):
    R = 'assets/raw/'; a = np.asarray(Image.open(R + n + '_Diffuse.jpg').convert('RGB').resize((s, s), Image.LANCZOS)) / 255.; ao = np.asarray(Image.open(R + n + '_AO.jpg').convert('L').resize((s, s), Image.LANCZOS)) / 255.; d = a * (.45 + .55 * ao[..., None]); l = d.mean(-1, keepdims=True); d = (l + (d - l) * jenuh); m = d.mean((0, 1)); d = np.clip((m + (d - m) * kontras) * np.array(warna), 0, 1); Image.fromarray((d * 255).astype(np.uint8)).save(out + '.webp', quality=q, method=6); print(out, 'rata', (d.mean((0, 1)) * 255).astype(int), os.path.getsize(out + '.webp') // 1024, 'KB')
    if normal: nn = np.asarray(Image.open(R + n + '_nor_gl.jpg').convert('RGB').resize((s, s), Image.LANCZOS)) / 255.; h = np.asarray(Image.open(R + n + '_Displacement.jpg').convert('L').resize((s, s), Image.LANCZOS)) / 255.; h = (h - h.min()) / np.ptp(h); Image.fromarray((np.dstack([nn[..., 0], nn[..., 1], h]) * 255).astype(np.uint8)).save(out + '_n.jpg', quality=q, subsampling=0, optimize=True)
def pohonLatar(I, seed, dasar, tinggi, warna, terang, n=900, kabut=None):   # barisan tajuk pohon jauh: gumpalan bulat bertekstur
    m = Image.new('L', (W, 260), 0); d = ImageDraw.Draw(m); t = Image.new('L', (W, 260), 90); dt = ImageDraw.Draw(t); r = random.Random(seed); y0 = 200; k = H0 / 180; g = der(23, seed) * .6 + der(71, seed + 1) * .4
    for i in range(n):
        x = r.uniform(0, W); h = (dasar + tinggi * g[int(x)]) * k * r.uniform(.45, 1.05)
        for q in range(26): a = r.uniform(0, 6.28); s = h * r.uniform(.10, .24); u = r.random() ** .5; px = x + math.cos(a) * h * .5 * u; py = y0 - h * .62 + math.sin(a) * h * .42 * u; v = int(120 + 100 * (-math.sin(a)) * u + r.uniform(-38, 38)); [(d.ellipse((X - s, py - s, X + s, py + s), fill=255), dt.ellipse((X - s, py - s, X + s, py + s), fill=max(20, min(255, v)))) for X in (px, px - W, px + W)]
    d.rectangle((0, y0 - int(dasar * k * .45), W, 260), fill=255); j = int(90 * k) - y0; M = np.zeros((H, W), np.float32); Tt = np.full((H, W), .35, np.float32); hh = min(260, H - j); M[j:j + hh] = (np.asarray(m.filter(ImageFilter.GaussianBlur(.8))) / 255.)[:hh]; Tt[j:j + hh] = (np.asarray(t.filter(ImageFilter.GaussianBlur(.7))) / 255.)[:hh]; M[j + hh:] = 1
    c = warna * (1 - Tt[..., None]) + terang * Tt[..., None]
    if kabut is not None: c = c * (1 - kabut[1]) + kabut[0] * kabut[1]
    return I * (1 - M[..., None]) + c * M[..., None]

def gunung(I, a0, w, h, bibir, sd, cat, kb, kf, A, E=22, curam=2.5, alur=.16):   # gunung dari peta tinggi 3D: alur erosi bercabang, disinari matahari, lalu diproyeksikan ke cakrawala
    nx, ny = int(2 * w / 360 * W), 700; X = np.linspace(-1, 1, nx)[None].astype(np.float32); Y = np.linspace(-1, .15, ny)[:, None].astype(np.float32); r = np.sqrt(X * X + Y * Y) + 1e-4; th = np.arctan2(X, -Y)
    def nz(u, v, q): R = np.random.RandomState(sd * 31 + q).rand(256, 256); i = np.floor(u).astype(int); j = np.floor(v).astype(int); f = u - i; g = v - j; f = f * f * f * (f * (f * 6 - 15) + 10); g = g * g * g * (g * (g * 6 - 15) + 10); K = lambda a, b: R[(j + b) % 256, (i + a) % 256]; return (K(0, 0) * (1 - f) + K(1, 0) * f) * (1 - g) + (K(0, 1) * (1 - f) + K(1, 1) * f) * g
    fb = lambda k, q, o=5: sum(nz(X * k * 2 ** i + 40, Y * k * 2 ** i + 40, q + i) * .5 ** i for i in range(o)) / 1.94
    wx = (fb(3, 50) - .5) * .5; g = 0; 
    for i, (f, z, am) in enumerate([(2.6, 1.2, 1), (5.5, 2.4, .6), (11, 5, .34), (23, 11, .2), (47, 24, .11)]): g = g + am * (np.abs(2 * nz((th + wx) * f + 60, r * z + 9 + i * 7, i) - 1) ** .8 - .5)
    c = (np.exp(-curam * r) - np.exp(-curam)) / (1 - np.exp(-curam)) * 1.0; T = np.minimum(c, bibir + .02 * (fb(9, 70) - .5) + .025 * np.sin(th * 2 + sd)); dl = ss(bibir + .10, bibir + .24, c); T = T - dl * .16; Z = T + (g * alur + (fb(14, 80) - .5) * .05) * np.clip(r * 3.2, 0, 1) * np.clip(1.15 - r, 0, 1)
    k = h / w * 1.25; dx = np.gradient(Z, 2 / nx, axis=1) * k; dy = np.gradient(Z, 1.15 / ny, axis=0) * k; ln = np.sqrt(dx * dx + dy * dy + 1); da = math.radians((A - a0 + 180) % 360 - 180); e = math.radians(E); sx, sy, sz = math.sin(da) * math.cos(e), math.cos(da) * math.cos(e) * -.35, math.sin(e)
    li = np.clip((-dx * sx - dy * sy + sz) / ln, 0, 1); ao = np.clip(.72 + g * .5, .35, 1.1); col = cat(Z, li, ao, 1 / ln, fb, r); D = 2.2; el2 = (Z * h * D / (D + 1 + Y)).astype(np.float32); el2 = el2 * (D + 0) / D; M = np.maximum.accumulate(el2, 0); x0 = int((a0 - w + 180) / 360 * W); J = I.copy()
    for i in range(nx):
        q = M[:, i]; top = q[-1]; j0 = max(0, int((90 - top) * H0 / 180)); rows = np.arange(j0, min(H, int(H0 * .5) + 4)); 
        if not len(rows) or top < .05: continue
        d = np.minimum(np.searchsorted(q, el[rows]), ny - 1); C1 = col[d, i]; f = ss(kf, -.2, el[rows])[:, None]; C1 = C1 * (1 - f) + kb * f; al = np.clip((top - el[rows]) * H0 / 180 + .5, 0, 1)[:, None]; tp = ss(0, .06, i / nx) * ss(1, .94, i / nx); X1 = (x0 + i) % W; J[rows, X1] = J[rows, X1] * (1 - al) + C1 * al if tp > .99 else J[rows, X1] * (1 - al * tp) + C1 * al * tp
    return J
def batuan(c, hijau=0., hawa=.12, biru='#9db4cf'):
    def f(Z, li, ao, n, fb, r): h = np.clip(ss(.62, .12, Z + (fb(6, 90) - .5) * .5) * ss(.55, .8, n) * hijau, 0, 1)[..., None]; k = C(c) * (.75 + .5 * fb(20, 95))[..., None]; k = k * (1 - h) + C('#66743f') * h; v = k * (C('#ffe9cf') * 1.45 * li[..., None] + C('#8fa9cf') * .42 * ao[..., None]); return v * (1 - hawa) + C(biru) * hawa
    return f
def dataran(I, warna, kb, sd, tepi=(.15, -.35), kabutE=2.2):   # tanah lapang di bawah cakrawala: petak-petak makin rapat ke kejauhan, berkabut di ujung
    v = 1 / np.tan(np.radians(np.clip(-EL, .12, 12))); k = np.clip(np.log(v) / np.log(480) * 511, 0, 511).astype(int)[:, 0]; n = np.zeros((H, W), np.float32)
    for q, (nx, a) in enumerate([(24, .5), (70, .3), (210, .2)]):
        r = np.random.RandomState(sd + q).rand(512, nx).astype(np.float32); r = np.asarray(Image.fromarray(np.hstack([r, r[:, :2]])).resize((int(W * (nx + 2) / nx), 512), Image.BICUBIC))[:, :W]; r = np.asarray(Image.fromarray(r).filter(ImageFilter.GaussianBlur(0)) if False else r); r = (r + np.roll(r, 1, 0) * .8 + np.roll(r, 2, 0) * .5) / 2.3; n += a * r[k]
    n = np.clip((n - .5) * 1.7 + .5, 0, 1); c = np.zeros((H, W, 3), np.float32); p = np.linspace(0, 1, len(warna)); 
    for i in range(3): c[..., i] = np.interp(n, p, [w[i] for w in warna])
    f = np.exp(EL / kabutE * 1.0)[..., None] * .8; f = np.where(EL[..., None] < 0, f, .8); c = c * (1 - f) + kb * f; w = ss(tepi[0], tepi[1], EL)[..., None]; return I * (1 - w) + c * w
def pantai():
    A, E = -62, 15; d = sudut(A, E); aw = awan(80); I = gradasi([(90, '#1f4488'), (50, '#3f6fb0'), (30, '#7f8fc4'), (17, '#d98fa0'), (8, '#ef8d62'), (0, '#f07a3c'), (-12, '#f07a3c')])
    I = I * (1 - .0 * d[..., None]) + C('#ffb45e') * (np.exp(-d / 20) * .55)[..., None] + C('#ffe3a8') * (np.exp(-d / 5) * 1.6)[..., None]; naik = np.clip(aw * 2.2, 0, 1)[..., None]; turun = np.clip(-aw * 1.6, 0, 1)[..., None]
    n = derau2(10, 26, 5); garis = ss(.52, .72, n) * ss(1, 6, EL) * ss(46, 16, EL); dekat = np.exp(-d / 40)[..., None]; I = I * (1 + .9 * naik * dekat) * (1 - .35 * turun); cw = C('#d98a86') * (1 - dekat) + C('#ffd29a') * 1.6 * dekat; I = I * (1 - .62 * garis[..., None]) + cw * .62 * garis[..., None]
    # laut: pantulan langit makin dekat makin biru-hijau, jalur kilau matahari
    lt = EL < 0; cer = I[int(H0 * .5) - 1 - np.clip(((-el) * 2.0 * H0 / 180).astype(int), 0, 700)]; dal = ss(0, -7, EL)[..., None]; L = cer * (.62 - .42 * dal) + C('#10586e') * (.25 + .75 * dal); om = derau2(110, 420, 9, 3); L *= (.62 + .76 * om)[..., None]; kl = np.exp(-(np.abs((az[None] - A + 180) % 360 - 180) / (2.2 + np.abs(EL) * 1.5)) ** 2) * ss(.48, .66, om); L += C('#ffdc9a') * (kl * 3.2 * ss(-12, -.5, EL))[..., None]; I = np.where(lt[..., None], L, I)
    # pulau jauh & tanjung
    kb = I[int(H0 * .5) - 14:int(H0 * .5) - 13]; g = np.full(W, -9.); 
    for a, w, h, s in [(-104, 13, 4.4, 3), (-88, 6, 2.0, 6), (-22, 17, 3.4, 9), (8, 9, 1.7, 12)]: x = (az - a) / w; b = np.clip(1 - x * x, 0, 1) ** .8 * h * (.62 + .5 * punggung(s, 0, 1, 23)); g = np.maximum(g, np.where(np.abs(x) < 1, b, -9.))
    m = (ss(.05, -.05, EL - g[None]) * (EL > -.03))[..., None]; I = I * (1 - m) + (C('#5b4a5e') * .55 + kb * .30) * m
    # daratan di belakang pilot: bukit rendah & kebun kelapa
    q = np.where((az > 24) & (az < 176), 1., 0); q = np.convolve(np.r_[q[-60:], q, q[:60]], np.ones(121) / 121, 'valid'); p = punggung(31, .4, 6.5, 13) * q - 12 * (1 - q); I = tutup(I, p, C('#6d6a72') * .8, C('#e6a97f') * .8, 4); r = random.Random(3); im = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(im); k = H0 / 180
    for i in range(210):
        a = r.uniform(20, 180); x = (a + 180) / 360 * W; y = 90 * k + 6; h = r.uniform(3.2, 7.2) * k; m2 = r.uniform(-.16, .16); tx, ty = x + m2 * h, y - h; dr.line((x, y, x + m2 * h * .35, y - h * .5, tx, ty), fill=255, width=max(2, int(h * .03)))
        for q2 in range(11): b = q2 / 10 * math.pi * 1.25 - .39 + r.uniform(-.1, .1); l = h * r.uniform(.26, .34); P = [(tx + math.cos(b) * l * t, ty - math.sin(b) * l * t + l * .75 * t * t) for t in (0, .25, .5, .75, 1)]; [dr.line((*P[j], *P[j + 1]), fill=255, width=max(1, int(h * .035 * (1.2 - j * .28)))) for j in range(4)]
    q3 = np.asarray(im.filter(ImageFilter.GaussianBlur(.7))) / 255.; I = I * (1 - q3[..., None]) + C('#3c4a35') * .75 * q3[..., None]; bw = ((EL < 0) & (az[None] > 14) & (az[None] < 186))[..., None]; w2 = (ss(12, 30, az) * ss(180, 172, az) * ss(.1, -.3, EL))[..., None]; J = dataran(I, [C('#b98755'), C('#dcae7c'), C('#ecc898')], C('#efb68a') * .9, 70); I = I * (1 - w2) + J * w2
    simpan('pantai', I, (A, 17), (2.55, 1.75, 1.08), .74, C('#c89a68') * .7); muka('gravelly_sand', 'assets/pantai/tanah', (1.10, 1.05, .98), .62, normal=False, kontras=.8); muka('withered_grass', 'assets/pantai/rumput', (1.35, 1.22, 1.0), .55, normal=False, kontras=.5)

def kawah():
    A, E = -28, 17; d = sudut(A, E); aw = awan(-20); I = gradasi([(90, '#14407f'), (45, '#2f6cb4'), (22, '#5f9ad0'), (10, '#a9c6dc'), (3, '#e3d6c4'), (0, '#f3dcc0'), (-12, '#e6d3bd')]); I += C('#ffe2b4') * (np.exp(-d / 20) * .55 + np.exp(-d / 6) * 1.2)[..., None]; I = I * (1 + 1.0 * np.clip(aw * 2.4, 0, 1)[..., None]) * (1 - .22 * np.clip(-aw * 1.6, 0, 1)[..., None])
    kb = C('#ecd9c6') * .95
    I = tutup(I, punggung(3, 1.0, 9, 11), C('#8fa3bb') * .9, kb, 7)
    # asap dari puncak utama
    x = (az[None] - (-78)); n = derau2(46, 40, 60); e0 = EL - 21.0; cx = 1.6 + e0 * 1.25 + (derau2(14, 20, 71) - .5) * 9; lb = 1.6 + np.clip(e0, 0, 60) * .42; asap = np.exp(-((x - cx) / lb) ** 2) * ss(-1.5, 1.5, e0) * ss(34, 6, e0) * ss(.30, .62, n); I = I * (1 - .85 * asap[..., None]) + (C('#fff3e2') * (1.05 * n + .35)[..., None]) * .85 * asap[..., None]
    I = gunung(I, 118, 54, 20, .93, 27, batuan('#7c7264', 1., .22), kb, 6, A); I = gunung(I, -138, 36, 16, .88, 15, batuan('#80756a', .5, .22), kb, 5, A); I = gunung(I, 34, 40, 17, .84, 21, batuan('#7a6c60', .55, .20), kb, 5, A); I = gunung(I, -78, 48, 29, .76, 11, batuan('#75645a', .5, .10), kb, 7, A - 50, 26)
    kp = derau2(12, 60, 90, 4); f = np.exp(-((EL - 2.2 - 1.4 * (derau2(5, 3, 95, 2) - .5)) / 1.7) ** 2) * ss(.32, .62, kp) * .85; I = I * (1 - f[..., None]) + kb * 1.05 * f[..., None]; I = tutup(I, punggung(41, .1, 2.2, 21), C('#5d534c') * .9, kb, 1.2); I = dataran(I, [C('#3f3a3a'), C('#5f5650'), C('#7d7266')], kb, 74)
    simpan('kawah', I, (A, 27), (2.25, 1.88, 1.42), .80, C('#7b6f68') * .6); muka('gravelly_sand', 'assets/kawah/tanah', (.80, .79, .82), .22, normal=False); muka('red_dirt_mud_01', 'assets/kawah/rumput', (.86, 1.02, 1.16), .35, normal=False)

def malam():
    I = gradasi([(90, '#050816'), (45, '#0a1230'), (20, '#16204a'), (8, '#33305e'), (2, '#66466a'), (0, '#7a4f66'), (-12, '#0d1018')]); aw = awan(200); I *= (1 + .8 * np.clip(aw * 2, 0, 1)[..., None]) * (1 - .3 * np.clip(-aw * 1.5, 0, 1)[..., None]); r = np.random.RandomState(8); v = r.rand(H, W); k = (v > .99955) * r.rand(H, W) ** 3 * 2.2 * ss(9, 34, EL); b = np.zeros((H, W), np.float32)
    for i in range(130): y = int(r.rand() ** 1.2 * H * .72); x = r.randint(3, W - 3); s = r.uniform(.5, 2.4); b[y, x] = s; b[y, x - 1:x + 2] += s * .3; b[max(0, y - 1):y + 2, x] += s * .3
    I += ((k + b)[..., None] * np.array([.85, .92, 1.1])).astype(np.float32); d = sudut(-36, 33); I += C('#fdf6e3') * (ss(1.15, 1.0, d) * 2.2)[..., None] * (.72 + .28 * derau2(900, 400, 3, 2))[..., None] + C('#8fa8e8') * (np.exp(-d / 5) * .22)[..., None]
    I = tutup(I, punggung(3, 1, 5.5, 10), C('#1a1c38'), C('#5a4266') * .8, 4); kp = H0 / 180
    def kota(sd, n, hmin, hmax, lmin, lmax, badan, terang, pj):
        nonlocal I
        c = Image.new('RGB', (W, H), 0); m = Image.new('L', (W, H), 0); dc, dm = ImageDraw.Draw(c), ImageDraw.Draw(m); q = random.Random(sd); y0 = int(90 * kp) + 8; pus = der(7, sd)
        for i in range(n):
            x = q.uniform(0, W); w = q.uniform(lmin, lmax) * kp; h = (hmin + (hmax - hmin) * q.random() ** 2.1 * (.35 + 1.1 * pus[int(x)])) * kp; x0, x1, yt = int(x), int(x + w), int(y0 - h); f = q.uniform(.75, 1.25); wr = tuple(int(255 * min(1, z * f)) for z in badan); dm.rectangle((x0, yt, x1, y0), fill=255); dc.rectangle((x0, yt, x1, y0), fill=wr); jn = q.choice([(255, 206, 130), (255, 226, 178), (190, 220, 255), (255, 190, 110)]); isi = q.uniform(.25, .7)
            for yy in range(yt + 4, y0, pj + 2):
                for xx in range(x0 + 3, x1 - 2, pj + 1):
                    if q.random() < isi: t = q.uniform(.35, 1) * terang; dc.rectangle((xx, yy, xx + pj - 2, yy + pj - 2), fill=tuple(int(z * t) for z in jn))
            u = q.random()
            if u < .16 and h > hmax * .4 * kp: z = q.choice([(40, 210, 255), (255, 60, 160), (150, 90, 255), (60, 255, 170)]); dc.rectangle((x0, yt, x1, yt + 2), fill=z); dc.rectangle((x0, yt, x0 + 1, y0), fill=z); dc.rectangle((x1 - 1, yt, x1, y0), fill=z)
            elif u < .34: xm = (x0 + x1) // 2; a = int(h * .16) + 4; dm.line((xm, yt - a, xm, yt), fill=255, width=2); dc.line((xm, yt - a, xm, yt), fill=wr, width=2); dc.rectangle((xm - 1, yt - a - 1, xm + 1, yt - a + 1), fill=(255, 50, 40))
        c, m = np.asarray(c).astype(np.float32) / 255, np.asarray(m)[..., None] / 255.; hal = np.asarray(Image.fromarray((c * m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32) / 255; I = I * (1 - m) + (c ** 2.2) * 1.5 * m + hal ** 1.6 * .75
    kota(4, 430, 1.2, 12, .5, 1.5, (.17, .15, .26), .62, 4); kota(9, 250, .9, 17, .9, 2.4, (.075, .08, .15), 1., 6); g = np.exp(-(EL / 2.6) ** 2)[..., None]; I = I + C('#ff9d5c') * .10 * g; tz = int(H0 * .5); y = np.arange(tz, H); om = derau2(150, 330, 77, 3)[tz:]; src = np.clip(tz - 1 - ((y - tz) * 1.5).astype(int), 0, tz); P = I[src] ; P = np.asarray([np.convolve(P[:, :, c].ravel(), np.ones(7) / 7, 'same').reshape(P.shape[:2]) for c in range(3)]).transpose(1, 2, 0); ge = ((om - .5) * 90).astype(int); xx = (np.arange(W)[None] + ge) % W; P = np.take_along_axis(P, xx[..., None].repeat(3, 2), 1)
    m = np.zeros_like(P); [m.__iadd__(np.roll(P, s, 0) if s else P) for s in (0, 5, 11, 18)]; I = I.copy(); I[tz:] = (m / 4 * (.42 + .75 * om[..., None]) * .85 + C('#0b1c34') * .5) * ss(-14, 1, EL[tz:])[..., None] + C('#0c1626') * .5 * ss(-2, -11, EL[tz:])[..., None]; I[tz - 2:tz + 3] = C('#1a1420') * .6
    simpan('malam', I, (52, 52), (1.05, 1.12, 1.30), .30, C('#1b2430') * .5, dict(malam=1), 78)

def sakura():
    A, E = 34, 34; d = sudut(-150, 30); aw = awan(120); I = gradasi([(90, '#1b5fb4'), (45, '#3a88d6'), (22, '#74b4e8'), (8, '#c4dcee'), (0, '#f3d3da'), (-12, '#f0dfe2')]); I = I * (1 + 1.35 * np.clip(aw * 2.4, 0, 1)[..., None]) * (1 - .14 * np.clip(-aw * 1.6, 0, 1)[..., None]); kb = C('#eee6ee')
    I = tutup(I, punggung(8, 1.5, 6, 12), C('#9fb4d2'), kb, 5)
    # gunung besar bertudung salju
    def salju(Z, li, ao, n, fb, r): m = ss(-.05, .05, Z - .40 - (fb(9, 90) - .5) * .42 + (n - .85) * .5)[..., None]; k = C('#5a6a8a') * (.8 + .4 * fb(20, 95))[..., None] * (1 - m) + C('#fdfdff') * m; v = k * (C('#fff3e4') * 1.25 * li[..., None] + C('#9dbbe8') * .62 * ao[..., None]); return v * .90 + C('#bcd2ec') * .10
    I = gunung(I, -74, 46, 31, .84, 5, salju, kb, 6.5, 0, 34, 2.6, .10)
    I = tutup(I, punggung(17, .6, 5.2, 15), C('#7f9a93'), kb, 3.6); I = tutup(I, punggung(23, .4, 3.4, 19), C('#5f8468'), kb * .95, 2.2)
    I = pohonLatar(I, 3, 1.6, 2.6, C('#a05a78'), C('#ffc4d8') * 1.1, 620, (kb, .30)); I = pohonLatar(I, 7, 1.0, 2.6, C('#8e4464'), C('#ffb2cc') * 1.1, 460, (kb, .08)); I = dataran(I, [C('#5e8f3c'), C('#7fae4a'), C('#9cc25a'), C('#f3a8c4'), C('#f7cfdd')], C('#e9d3cf') * .9, 81, (-.6, -1.2), 1.6)
    simpan('sakura', I, (A, 40), (2.0, 1.84, 1.62), .86, C('#7f9a58') * .6)

def daun():   # atlas 2x2: 0 sakura, 1 cemara, 2 pelepah kelapa, 3 rumpun rumput
    S = 1024; r = random.Random(6); K = []
    def baru(): im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
    im, d = baru(); cb = []
    for i in range(11): a = -math.pi / 2 + (i - 5) * .30; l = S * r.uniform(.45, .62); P = [(S / 2, S * .97)]; [P.append((P[-1][0] + math.cos(a + r.uniform(-.25, .25)) * l / 6, P[-1][1] + math.sin(a + r.uniform(-.25, .25)) * l / 6)) for _ in range(6)]; d.line(P, fill=(74, 52, 48, 255), width=7); cb += P[1:]
    for i in range(3400):
        p = r.choice(cb); x, y = p[0] + r.gauss(0, S * .062), p[1] + r.gauss(0, S * .062); s = r.uniform(9, 15)
        if math.hypot((x - S / 2) / (S * .46), (y - S * .52) / (S * .46)) > 1: continue
        t = .62 + .38 * i / 3400; b = r.random(); w = (int(255 * t), int((168 + 50 * b) * t), int((196 + 38 * b) * t), 255); a0 = r.uniform(0, 6.28)
        for q in range(5): a = a0 + q * 1.2566; px, py = x + math.cos(a) * s * .62, y + math.sin(a) * s * .62; d.ellipse((px - s * .52, py - s * .52, px + s * .52, py + s * .52), fill=w)
        d.ellipse((x - s * .24, y - s * .24, x + s * .24, y + s * .24), fill=(int(214 * t), int(70 * t), int(116 * t), 255))
    K.append(im); im, d = baru(); d.line((S / 2, S * .98, S / 2, S * .05), fill=(82, 62, 44, 255), width=12)
    for i in range(17):
        y = S * (.95 - i * .053); l = S * .46 * (1 - i / 18) ** .8
        for sd in (-1, 1):
            x1, y1 = S / 2 + sd * l, y - l * .30; d.line((S / 2, y, x1, y1), fill=(82, 62, 44, 255), width=5)
            for q in range(120): t = q / 119; bx, by = S / 2 + (x1 - S / 2) * t, y + (y1 - y) * t; g = r.uniform(.55, 1.1); nl = r.uniform(26, 50) * (1.1 - .5 * t); a = r.choice((-1, 1)) * r.uniform(.5, 1.2) - (0 if sd > 0 else math.pi) * 1; d.line((bx, by, bx + math.cos(a) * nl, by + math.sin(a) * nl), fill=(int(62 * g), int(88 * g), int(58 * g), 255), width=7)
    K.append(im); im, d = baru()
    for i in range(46):   # anak daun kelapa
        t = i / 45; y = S * (.97 - t * .80); l = S * .47 * math.sin(math.pi * (.10 + .87 * t)) ** .7
        for sd in (-1, 1): a = .55 + .55 * t + r.uniform(-.07, .07); g = r.uniform(.72, 1.12); x1, y1 = S / 2 + sd * math.cos(a) * l, y - math.sin(a) * l * .75; w = 6.5; d.polygon([(S / 2, y - w), (S / 2 + sd * l * .4 * math.cos(a), y - math.sin(a) * l * .33 - w), (x1, max(8, y1)), (S / 2 + sd * l * .4 * math.cos(a), y - math.sin(a) * l * .28 + w), (S / 2, y + w)], fill=(int(98 * g), int(124 * g), int(62 * g), 255))
    d.line((S / 2, S * .99, S / 2, S * .14), fill=(168, 172, 96, 255), width=11); K.append(im); im, d = baru()
    for i in range(150):
        a = max(-.62, min(.62, r.gauss(0, .3))); l = S * r.uniform(.45, .9) * (1 - abs(a) * .38); g = r.uniform(.6, 1.12); c = r.random(); x0 = S / 2 + r.uniform(-.05, .05) * S; P = [(x0 + math.sin(a) * l * t * (.6 + .6 * t), S * .98 - math.cos(a * .9) * l * t) for t in [q / 7 for q in range(8)]]; P = [(min(S * .97, max(S * .03, x)), max(S * .03, y)) for x, y in P]; w = (int((140 + 60 * c) * g), int((146 + 20 * c) * g), int((74 + 20 * c) * g), 255); [d.line((*P[j], *P[j + 1]), fill=w, width=max(3, 11 - j)) for j in range(7)]
    K.append(im); at = Image.new('RGBA', (1024, 1024)); [at.paste(c.resize((512, 512), Image.LANCZOS), (i % 2 * 512, i // 2 * 512)) for i, c in enumerate(K)]
    q = np.asarray(at).astype(float); al = q[..., 3:] / 255; rgb = q[..., :3] * al; w = al[..., 0]; o = np.zeros_like(rgb); ow = np.zeros_like(al); bb = lambda a, R: np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(R))).astype(float)
    for R in (0, 2, 6, 18, 50): B, Wb = (np.dstack([bb(rgb[..., k], R) for k in range(3)]), bb(w * 255, R)[..., None] / 255) if R else (rgb, al); t = np.clip(1 - ow, 0, 1) * (Wb > .02); o += t * B / np.maximum(Wb, 1e-4); ow += t
    os.makedirs('assets/tropis', exist_ok=True); im = Image.fromarray(np.dstack([np.clip(np.where(ow > 0, o, 90), 0, 255), q[..., 3]]).astype(np.uint8)); im.save('assets/tropis/daun.webp', quality=74, alpha_quality=72, method=6, exact=True); v = Image.new('RGB', (1024, 1024), (150, 180, 220)); v.paste(im, (0, 0), im); v.save('uji-foto/k/atlas2.png'); print('daun', os.path.getsize('assets/tropis/daun.webp') // 1024, 'KB')
    k = np.asarray(Image.open('assets/kulit.webp').convert('RGB')).astype(float); l = k.mean(-1, keepdims=True); yy = np.arange(512)[:, None, None]; cin = .72 + .28 * np.abs(np.sin(yy / 512 * math.pi * 8)) ** .5; Image.fromarray(np.clip((l * .8 + k * .2) * np.array([1.12, 1.03, .95]) * cin * 1.12, 0, 255).astype(np.uint8)).save('assets/tropis/kulit.webp', quality=66, method=6)
for n in sys.argv[1:] or ['pantai', 'kawah', 'malam', 'sakura', 'daun']: globals()[n]()
