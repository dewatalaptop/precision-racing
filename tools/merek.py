# Logo Precision Racing -> assets/merek/logo.webp, ikon/pr-*.png, assets/merek/bagikan.jpg.  python tools/merek.py <logo asli.png>
import sys, os, numpy as np
from PIL import Image, ImageFilter
from collections import deque
R = os.path.join(os.path.dirname(__file__), '..'); os.makedirs(R + '/assets/merek', exist_ok=True)
im = Image.open(sys.argv[1]).convert('RGB'); W, H = im.size; print(W, H); s = W / 1672
a = np.asarray(im).astype(np.float32) / 255; t = a.max(2)
# alas hitam mengikuti siluet logo supaya terbaca di atas gambar trek
from PIL import ImageDraw
PAD = int(30 * s); a = np.pad(a, ((PAD, PAD), (PAD, PAD), (0, 0))); t = a.max(2); t[int(790 * s) + PAD:] = 0; a[int(790 * s) + PAD:] = 0
m = Image.fromarray(((t > .16) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9 * s)).point(lambda v: 255 if v > 14 else 0)
luar = m.copy(); ImageDraw.floodfill(luar, (0, 0), 128); m = luar.point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.GaussianBlur(2.5 * s))
alas = np.asarray(m).astype(np.float32) / 255 * .94; al = t + alas * (1 - t); warna = np.where(al[..., None] > .004, a / np.maximum(al[..., None], .004), 0)
o = Image.fromarray((np.dstack([np.clip(warna, 0, 1), al]) * 255 + .5).astype(np.uint8), 'RGBA').crop((PAD // 3, int(40 * s), a.shape[1] - PAD // 3, int(822 * s) + PAD // 3)); a = a[PAD:-PAD, PAD:-PAD]
o.resize((840, round(840 * o.height / o.width)), Image.LANCZOS).save(R + '/assets/merek/logo.webp', quality=80, method=6)
# ikon: P perak + R merah dari logo itu sendiri
def huruf(kotak, benih, uji):
    x0, y0, x1, y1 = [int(v * s) for v in kotak]; b = a[y0:y1, x0:x1]; ok = uji(b); lihat = np.zeros(ok.shape, bool); q = deque([(int(benih[1] * s) - y0, int(benih[0] * s) - x0)]); assert ok[q[0]]
    while q:
        y, x = q.popleft()
        if 0 <= y < ok.shape[0] and 0 <= x < ok.shape[1] and ok[y, x] and not lihat[y, x]: lihat[y, x] = 1; q.extend([(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)])
    M = Image.fromarray((lihat * 255).astype(np.uint8)); bb = M.getbbox(); g = Image.fromarray((b * 255).astype(np.uint8)).convert('RGBA'); g.putalpha(M.filter(ImageFilter.GaussianBlur(.7))); return g.crop(bb)
P = huruf((60, 385, 420, 575), (200, 412), lambda b: b.min(2) > .5); Q = huruf((330, 535, 640, 670), (480, 556), lambda b: (b[..., 0] > .5)); print(P.size, Q.size)
S = 1024; I = Image.new('RGBA', (S, S), '#08090b'); w = 800; p = P.resize((w, round(P.height * w / P.width)), Image.LANCZOS); w2 = 690; r = Q.resize((w2, round(Q.height * w2 / Q.width)), Image.LANCZOS)
h = p.height + r.height - 34; y = (S - h) // 2; I.alpha_composite(p, (92, y)); I.alpha_composite(r, (262, y + p.height - 34))
for n in (512, 192, 180): I.convert('RGB').resize((n, n), Image.LANCZOS).save(f'{R}/ikon/pr-{n}.png', optimize=True)
b = Image.new('RGB', (1200, 630)); q = im.resize((1120, round(1120 * H / W)), Image.LANCZOS); b.paste(q, (40, (630 - q.height) // 2)); b.save(R + '/assets/merek/bagikan.jpg', quality=84)
u = Image.new('RGBA', (1500, 480), '#7f9a6a'); l = Image.open(R + '/assets/merek/logo.webp'); u.alpha_composite(l.convert('RGBA'), (10, 20)); u.paste(I.resize((400, 400)), (1000, 20)); u.paste(I.resize((60, 60), Image.LANCZOS), (1420, 20)); u.convert('RGB').save(R + '/uji-foto/merek.png')
