// Pohon, semak, dan pakis: batang bertekstur kulit kayu, daun berupa kartu dari foto daun asli. Tiap jenis punya versi dekat & jauh.
import { Mesh } from './bentuk.js';
import { acak } from './dunia.js';
const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// kartu daun: pangkal p, arah tumbuh d, ukuran s, petak atlas t, pusat tajuk c untuk normal membulat
function kartu(M, p, d, putar, s, t, c, ao, lebar = 1) {
  d = nrm(d); let r = nrm(crs(d, Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0])); const f = crs(r, d), cs = Math.cos(putar), sn = Math.sin(putar); r = r.map((q, i) => q * cs + f[i] * sn); const u0 = (t % 2) / 2 + .006, v0 = (t >> 1) / 2 + .006, o = M.nv; M.set({ kind: 11, rough: .55, metal: 0, col: [ao, ao, ao] });
  for (const [a, b] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { const q = p.map((e, i) => e + r[i] * a * s * lebar + d[i] * b * s), n = nrm(q.map((e, i) => (e - c[i]) * (i === 1 ? 1.3 : 1) + (i === 1 ? .25 : 0))); M.v(q, n, u0 + (a + .5) * .488, v0 + (1 - b) * .488); } M.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
}
function batang(M, titik, seg, ao = 1) { for (let i = 1; i < titik.length; i++) { const [a, ra] = titik[i - 1], [b, rb] = titik[i]; M.set({ kind: 10, rough: .9, metal: 0, col: [ao, ao, ao] }); M.cyl(a, b, ra, rb, seg, false); } }
// tajuk = beberapa gumpal daun di ujung dahan; tiap gumpal gelap di bawah & dalam, terang di atas. rinci: 0 dekat, 2 model sangat rinci yang hanya dipotret saat memuat
function gumpal(M, R, L, C, n, s, t, pipih) {
  const lo = Math.min(...L.map(l => l[1] - l[3] * pipih)), hi = Math.max(...L.map(l => l[1] + l[3] * pipih));
  for (const [x, y, z, r] of L) for (let i = 0; i < n; i++) { const e = 1 - 1.72 * (i + .5) / n, a = i * 2.39996 + x * 9, k = Math.sqrt(Math.max(0, 1 - e * e)), jr = R(.45, .92), q = [Math.cos(a) * k, e, Math.sin(a) * k], p = [x + q[0] * r * jr, y + q[1] * r * jr * pipih, z + q[2] * r * jr];
    const luar = Math.min(1, Math.hypot(p[0] - C[0], (p[1] - C[1]) * 1.2, p[2] - C[2]) / C[3]), ao = (.34 + .66 * luar) * (.60 + .40 * Math.max(0, Math.min(1, e * .7 + .5))) * (.72 + .28 * (p[1] - lo) / (hi - lo)) * R(.86, 1.1);
    kartu(M, p, [q[0] + R(-.55, .55), q[1] * .6 + R(-.25, .6), q[2] + R(-.55, .55)], R(0, 3.1), s * R(.75, 1.2), t, [x * .6 + C[0] * .4, y - r * .35, z * .6 + C[2] * .4], Math.min(1, ao)); }
}
const dahan = (M, a, b, r0, r1, sg) => { const m = a.map((q, i) => (q + b[i]) / 2); m[1] += Math.hypot(b[0] - a[0], b[2] - a[2]) * .10; batang(M, [[a, r0], [m, (r0 + r1) / 2], [b, r1]], sg); };
export function modelFlora(jenis, rinci, benih = 0) {
  const lod = rinci === 1, foto = rinci === 2, M = new Mesh(), r = acak(jenis.length * 97 + jenis.charCodeAt(0) + benih * 131), R = (a, b) => a + r() * (b - a);
  if (jenis === 'rimba') {
    batang(M, [[[0, -.25, 0], .40], [[0, .2, 0], .27], [[.05, 1.3, .03], .20], [[.12, 3.2, .06], .165], [[.05, 5.0, 0], .12], [[.1, 6.9, .05], .03]], 9);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + .3; batang(M, [[[Math.cos(a) * .55, -.12, Math.sin(a) * .55], .05], [[Math.cos(a) * .12, .42, Math.sin(a) * .12], .12]], 5); }
    const L = [], n = 12; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = i * 2.39996 + benih, l = (i === n - 1 ? .1 : (1.95 - 1.25 * t * t) * R(.72, 1.05)), y = 3.75 + t * 3.35 + R(-.25, .25), e = [Math.cos(a) * l + .08, y, Math.sin(a) * l, R(.80, 1.08) * (1.05 - .22 * t)]; L.push(e); dahan(M, [.1, 2.7 + t * 2.7, .04], [e[0], y - .15, e[2]], .07, .02, foto ? 6 : 4); }
    gumpal(M, R, L, [.08, 5.1, 0, 2.7], foto ? 78 : 19, foto ? .52 : .98, 0, .78);
  } else if (jenis === 'akasia') {
    batang(M, [[[0, -.2, 0], .27], [[.03, .3, 0], .185], [[.16, 1.1, .05], .15], [[.12, 1.75, .02], .14]], 8);
    const L = [], n = 11; for (let i = 0; i < n; i++) { const k = Math.sqrt((i + .3) / n), a = i * 2.39996 + benih * 1.7, l = 1.95 * k, e = [Math.cos(a) * l, 3.62 + (1 - k * k) * .42 + R(-.16, .16), Math.sin(a) * l, R(.62, .86)]; L.push(e); dahan(M, [.13, 1.6, .02], [e[0], e[1] - .12, e[2]], .065, .014, foto ? 6 : 4); }
    gumpal(M, R, L, [.1, 3.3, 0, 2.1], foto ? 58 : 13, foto ? .46 : .80, 1, .34);
  } else if (jenis === 'sakura') {
    batang(M, [[[0, -.2, 0], .32], [[.02, .3, 0], .2], [[.14, 1.0, .06], .17], [[.08, 1.6, .02], .16]], 8);
    const L = [], n = 12; for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = i * 2.39996 + benih * 2.1, l = 2.0 * Math.sqrt(1 - t * t * .92) * R(.72, 1.05), e = [Math.cos(a) * l, 2.55 + t * 1.75 + R(-.2, .2), Math.sin(a) * l, R(.62, .92)]; L.push(e); dahan(M, [.09, 1.45, .02], [e[0], e[1] - .1, e[2]], .075, .015, foto ? 6 : 4); }
    gumpal(M, R, L, [0, 3.0, 0, 2.6], foto ? 66 : 17, foto ? .56 : .92, 0, .66);
  } else if (jenis === 'cemara') {
    batang(M, [[[0, -.2, 0], .2], [[0, 5.6, 0], .02]], 7); const c = [0, 2.2, 0], tg = foto ? 17 : 11; for (let i = 0; i < tg; i++) { const t = i / (tg - 1), y = .7 + t * 4.5, l = (1.75 * (1 - t) + .32) * (lod ? 1.15 : 1), n = foto ? 9 : 6; for (let q = 0; q < n; q++) { const a = q / n * 6.283 + i * 1.1 + benih; kartu(M, [Math.cos(a) * .04, y + .15, Math.sin(a) * .04], [Math.cos(a), -.22 + t * .5, Math.sin(a)], 1.57 * 0 + R(-.35, .35), l * R(.9, 1.12), 1, [0, y - .8, 0], .55 + .45 * t, 1.05); } } for (const a of [0, 1.57]) kartu(M, [0, 4.6, 0], [0, 1, 0], a, 1.35, 1, c, 1, .6);
  } else if (jenis === 'kelapa') {
    const T = [[0, -.2, 0], [.10, .5, 0], [.34, 1.7, .05], [.70, 3.2, .08], [1.16, 4.8, .06]], rr = [.21, .135, .105, .09, .075]; batang(M, (lod ? [0, 2, 4] : [0, 1, 2, 3, 4]).map(i => [T[i], rr[i]]), lod ? 4 : 8); const p = T[4], n = lod ? 9 : 17;
    if (!lod) { M.set({ kind: 10, rough: .7, col: [.75, .7, .5] }); for (let i = 0; i < 5; i++) { const a = i * 1.257, cx = p[0] + Math.cos(a) * .15, cy = p[1] - .1, cz = p[2] + Math.sin(a) * .15; M.grid(6, 4, (u, w) => { const f = u * 6.2832, e = (w - .5) * Math.PI; return [cx + Math.cos(e) * Math.cos(f) * .11, cy + Math.sin(e) * .13, cz + Math.cos(e) * Math.sin(f) * .11]; }); } }
    for (let i = 0; i < n; i++) { // pelepah melengkung: pita 2 lajur berbentuk V, 5 ruas
      const a = i * 2.39996, t0 = i / n, naik = 1.05 - 1.45 * t0 + R(-.1, .1), L = R(2.0, 2.45), lb = .52, ao = .62 + .38 * (1 - t0), rs = lod ? 3 : 5, o = M.nv, d = [Math.cos(a), Math.sin(a)], s = [-d[1], d[0]]; M.set({ kind: 11, rough: .5, metal: 0, col: [ao, ao, ao] });
      for (let q = 0; q <= rs; q++) { const t = q / rs, r1 = L * t * (1 - .16 * t * t), y = p[1] + L * (naik * t * .62 - (.62 + .25 * naik) * t * t), w = lb * (1 - .25 * t); for (const k of [-1, 0, 1]) M.v([p[0] + d[0] * r1 + s[0] * w * k, y - Math.abs(k) * w * .42, p[2] + d[1] * r1 + s[1] * w * k], [s[0] * k * .4 + d[0] * t * .5, 1, s[1] * k * .4 + d[1] * t * .5], .25 + k * .235, .5 + .006 + (1 - t) * .485); }
      for (let q = 0; q < rs; q++) for (const k of [0, 1]) { const b = o + q * 3 + k; M.i.push(b, b + 1, b + 4, b, b + 4, b + 3); } }
  } else if (jenis === 'muda') { if (!lod) batang(M, [[[0, -.1, 0], .035], [[.04, .5, 0], .025], [[0, 1.1, .03], .008]], 5); const n = lod ? 3 : 8; for (let i = 0; i < n; i++) { const a = i * 2.4; kartu(M, [Math.cos(a) * .06, lod ? 0 : .05 + (i % 4) * .2, Math.sin(a) * .06], [Math.cos(a) * (lod ? .1 : .75), 1, Math.sin(a) * (lod ? .1 : .75)], R(-.4, .4), lod ? 1.45 : R(.75, 1.05), 0, [0, .3, 0], .6 + .4 * (i % 4) / 3); } }
  else if (jenis === 'pakis') { const n = lod ? 2 : 6; for (let i = 0; i < n; i++) { const a = i * (lod ? 1.57 : 1.047) + .2; kartu(M, [Math.cos(a) * .02, -.03, Math.sin(a) * .02], [Math.cos(a) * (lod ? 0 : .55), 1, Math.sin(a) * (lod ? 0 : .55)], lod ? a : R(-.25, .25), lod ? .72 : R(.62, .8), 2, [0, -.1, 0], .75 + .25 * r(), 1.05); } }
  else { const n = lod ? 3 : 9; for (let i = 0; i < n; i++) { const a = i * 2.4; kartu(M, [Math.cos(a) * .1, -.04, Math.sin(a) * .1], [Math.cos(a) * (lod ? .15 : .7), 1, Math.sin(a) * (lod ? .15 : .7)], R(-.4, .4), lod ? 1.15 : R(.7, 1.1), 3, [0, .1, 0], .65 + .35 * r()); } }
  return M.data();
}
export const JAUH = { kelapa: [11, 130], cemara: [10, 130], sakura: [10, 130], rimba: [10, 130], akasia: [11, 130], muda: [9, 42], pakis: [6.5, 24], semak: [10, 60] }, TINGGI = { kelapa: [3.2, 3.8, 6], cemara: [3, 3.4, 6], sakura: [2.6, 3.2, 4.8], rimba: [6, 3.4, 8.5], akasia: [2.6, 3, 4.5], muda: [.6, .9, 1.4], pakis: [.35, .6, .7], semak: [.5, .8, 1.1] };
