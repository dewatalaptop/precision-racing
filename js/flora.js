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
export function modelFlora(jenis, lod) {
  const M = new Mesh(), r = acak(jenis.length * 97 + jenis.charCodeAt(0)), R = (a, b) => a + r() * (b - a);
  if (jenis === 'rimba') {
    const c = [.1, 6.3, 0], sg = lod ? 4 : 9; batang(M, lod ? [[[0, -.2, 0], .27], [[.1, 3.6, .05], .17], [[.05, 6.6, 0], .06]] : [[[0, -.25, 0], .42], [[0, .25, 0], .27], [[.05, 1.3, .03], .215], [[.12, 3.4, .06], .18], [[.05, 5.2, 0], .13], [[.1, 7.2, .05], .04]], sg);
    if (!lod) for (let i = 0; i < 5; i++) { const a = i * 1.257 + .3; batang(M, [[[Math.cos(a) * .55, -.12, Math.sin(a) * .55], .05], [[Math.cos(a) * .12, .42, Math.sin(a) * .12], .12]], 5); }
    for (let i = 0; i < (lod ? 0 : 7); i++) { const a = i * 2.4, y = 3.5 + i * .42; batang(M, [[[.1, y, .04], .075], [[Math.cos(a) * 1.0, y + .75, Math.sin(a) * 1.0], .045], [[Math.cos(a) * 1.8, y + 1.2, Math.sin(a) * 1.8], .015]], 5); }
    const n = lod ? 17 : 50; for (let i = 0; i < n; i++) { const e = 1 - 2 * (i + .5) / n, a = i * 2.39996, k = Math.sqrt(1 - e * e), q = [Math.cos(a) * k, e, Math.sin(a) * k], jr = i % 3 ? .62 : .3, p = [c[0] + q[0] * 2.0 * jr, c[1] + q[1] * 1.55 * jr - .35, c[2] + q[2] * 2.0 * jr]; kartu(M, p, [q[0] + R(-.3, .3), q[1] * .8 + R(-.1, .5), q[2] + R(-.3, .3)], R(0, 3.1), (lod ? 2.7 : 1.75) * R(.85, 1.2), 0, c, .62 + .38 * Math.max(0, e * .6 + .4)); }
  } else if (jenis === 'akasia') {
    batang(M, lod ? [[[0, -.2, 0], .2], [[.15, 1.6, 0], .13]] : [[[0, -.2, 0], .27], [[.03, .3, 0], .185], [[.16, 1.1, .05], .15], [[.12, 1.75, .02], .14]], lod ? 4 : 8); const cb = lod ? 4 : 7, c = [.1, 2.6, 0];
    for (let i = 0; i < cb; i++) { const a = i / cb * 6.283 + .4, l = R(1.1, 2.0); batang(M, [[[.13, 1.65, .02], .09], [[Math.cos(a) * l * .45, 2.6 + R(-.1, .2), Math.sin(a) * l * .45], .06], [[Math.cos(a) * l, 3.45 + R(-.1, .1), Math.sin(a) * l], .02]], lod ? 3 : 5); }
    const n = lod ? 30 : 92; for (let i = 0; i < n; i++) { const k = Math.sqrt((i + .5) / n), a = i * 2.39996, x = Math.cos(a) * k * 2.2, z = Math.sin(a) * k * 2.2, y = 3.35 + (1 - k * k) * .55 + R(-.14, .14); const luar = i % 3 === 0 ? 1.1 : .5; kartu(M, [x * .8, y - .1, z * .8], [Math.cos(a) * luar + R(-.5, .5), R(-.05, .4), Math.sin(a) * luar + R(-.5, .5)], i % 4 === 0 ? R(1.2, 1.9) : R(-.5, .5), (lod ? 1.5 : .95) * R(.8, 1.2), 1, c, .7 + .3 * r()); }
  } else if (jenis === 'muda') { if (!lod) batang(M, [[[0, -.1, 0], .035], [[.04, .5, 0], .025], [[0, 1.1, .03], .008]], 5); const n = lod ? 3 : 8; for (let i = 0; i < n; i++) { const a = i * 2.4; kartu(M, [Math.cos(a) * .06, lod ? 0 : .05 + (i % 4) * .2, Math.sin(a) * .06], [Math.cos(a) * (lod ? .1 : .75), 1, Math.sin(a) * (lod ? .1 : .75)], R(-.4, .4), lod ? 1.45 : R(.75, 1.05), 0, [0, .3, 0], .6 + .4 * (i % 4) / 3); } }
  else if (jenis === 'pakis') { const n = lod ? 2 : 6; for (let i = 0; i < n; i++) { const a = i * (lod ? 1.57 : 1.047) + .2; kartu(M, [Math.cos(a) * .02, -.03, Math.sin(a) * .02], [Math.cos(a) * (lod ? 0 : .55), 1, Math.sin(a) * (lod ? 0 : .55)], lod ? a : R(-.25, .25), lod ? .72 : R(.62, .8), 2, [0, -.1, 0], .75 + .25 * r(), 1.05); } }
  else { const n = lod ? 3 : 9; for (let i = 0; i < n; i++) { const a = i * 2.4; kartu(M, [Math.cos(a) * .1, -.04, Math.sin(a) * .1], [Math.cos(a) * (lod ? .15 : .7), 1, Math.sin(a) * (lod ? .15 : .7)], R(-.4, .4), lod ? 1.15 : R(.7, 1.1), 3, [0, .1, 0], .65 + .35 * r()); } }
  return M.data();
}
export const JAUH = { rimba: [15, 130], akasia: [17, 130], muda: [9, 42], pakis: [6.5, 24], semak: [10, 60] }, TINGGI = { rimba: [6, 3.4, 8.5], akasia: [2.6, 3, 4.5], muda: [.6, .9, 1.4], pakis: [.35, .6, .7], semak: [.5, .8, 1.1] };
