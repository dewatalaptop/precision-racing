// Bahan suara mobil RC, dihitung sekali saat permainan dimuat (tanpa unduhan).
// Tiap pita berisi N putaran motor; kecepatan putarnya mengikuti putaran motor di fisika, jadi semua nada (motor, gigi pinion, gardan) naik-turun bersama seperti mesin sungguhan.
import { ASPAL } from './trek.js';
// Truk 4x4 1/10: motor 4 kutub, pinion 13 / spur 54, gardan 13:37. Touring 1/10: motor 2 kutub, pinion 35 / spur 78, penggerak dalam 2:1 (gigi 40).
export const GIGI = ASPAL ? { kutub: 6, pinion: 35, spur: 78, gardan: 40, dalam: 2 } : { kutub: 12, pinion: 13, spur: 54, gardan: 37, dalam: 37 / 13 };
export const RASIO = GIGI.spur / GIGI.pinion * GIGI.dalam, ACUAN = 300;   // putaran motor per putaran roda; ACUAN = putaran motor/detik saat pita diputar 1x
const N = 600;
let benih = 7; const acak = () => { benih = benih * 16807 % 2147483647; return benih / 2147483647; };
const SIN = Float32Array.from({ length: 8193 }, (_, i) => Math.sin(i / 8192 * 2 * Math.PI)), sinus = f => SIN[(f - Math.floor(f)) * 8192 | 0];
// goyangan acak halus yang bersambung ujung ke ujung (k siklus terpanjang per pita)
function goyang(L, k) { const n = k * 2, v = Float32Array.from({ length: n }, () => acak() * 2 - 1), h = new Float32Array(L); for (let i = 0; i < L; i++) { const x = i / L * n, a = x | 0, t = x - a, s = t * t * (3 - 2 * t); h[i] = v[a] * (1 - s) + v[(a + 1) % n] * s; } return h; }
function rata(h, rms) { let q = 0, m = 0; for (const v of h) m += v; m /= h.length; for (const v of h) q += (v - m) ** 2; const k = rms / Math.sqrt(q / h.length || 1); for (let i = 0; i < h.length; i++) h[i] = (h[i] - m) * k; return h; }
// nada: [urutan per putaran motor, keras, goyang nada, urutan poros yang tidak persis bulat, dalamnya]
function pita(sr, nada, desis) {
  const L = Math.round(sr * N / ACUAN), h = new Float32Array(L), g1 = goyang(L, 45), g2 = goyang(L, 160), g3 = goyang(L, 420), bulat = o => Math.max(1, Math.round(o * N));
  nada.forEach(([o, a, fm, poros, am], j) => { const k = bulat(o) / L, p = bulat(poros || 1) / L, f0 = acak(), f1 = acak(), G = [g1, g2, g3][j % 3], H = [g2, g3, g1][j % 3]; for (let i = 0; i < L; i++) h[i] += a * (1 + am * sinus(i * p + f1) + .38 * G[i]) * sinus(i * k + f0 + fm * H[i] + fm * .5 * sinus(i * p)); });
  // gesekan gigi: desis yang berdenyut tiap gigi bertemu
  for (const [o, a, tajam, halus] of desis) { const k = bulat(o) / L; let y = 0, y2 = 0; for (let i = -400; i < L; i++) { const w = acak() * 2 - 1; y += (w - y) * halus; y2 += (y - y2) * .06; if (i >= 0) h[i] += a * (y - y2) * (.12 + (.5 + .5 * sinus(i * k)) ** tajam * (1 + .5 * g2[i])); } }
  const s = Math.min(300, L); for (let i = 0; i < s; i++) { const t = i / s; h[L - s + i] = h[L - s + i] * (1 - t) + h[0] * t; } return rata(h, .2);
}
// bunyi benturan plastik/sasis: beberapa ragam getar yang cepat padam + ketukan awal
function ketuk(sr, ragam, lama, desis) { const L = sr * lama | 0, h = new Float32Array(L); for (const [f, a, d] of ragam) { const p = acak(); for (let i = 0; i < L; i++) h[i] += a * Math.exp(-i / sr / d) * sinus(i * f / sr + p); } let y = 0; for (let i = 0; i < L; i++) { y += (acak() * 2 - 1 - y) * .55; h[i] = (h[i] + y * desis * Math.exp(-i / sr / .006)) * Math.min(1, i / (sr * .0006)) * Math.min(1, (L - i) / (sr * .01)); } let m = 0; for (const v of h) m = Math.max(m, Math.abs(v)); for (let i = 0; i < L; i++) h[i] /= m; return h; }
// ban di tanah berkerikil: gemeretak kering dari desis pendek yang rapat. Sengaja tanpa nada: butiran bernada terdengar seperti tetesan air.
function kerikil(sr) { const L = sr * 2, h = new Float32Array(L), ds = Float32Array.from({ length: L }, () => acak() * 2 - 1); for (let n = 0; n < 2000; n++) { const a = acak() * L | 0, d = sr * (.0015 + acak() * .006), g = .5 + acak() * .7, s = .12 + acak() * .3; const pd = Math.exp(-1 / d), o = acak() * L | 0; let y = 0, z = 0, e = g; for (let i = 0; i < d * 4; i++) { y += (ds[(o + i) % L] - y) * s; z += (y - z) * .03; e *= pd; h[(a + i) % L] += Math.min(1, i / (d * .4)) * e * (y - z); } } return rata(h, .16); }
export function bahan(sr) {
  benih = 7; const { kutub: e, pinion: p, spur: s, gardan: g } = GIGI, sp = p / s, rd = 1 / RASIO, gd = g * rd;   // sp: putaran poros spur, rd: roda, gd: pertemuan gigi gardan, semua per putaran motor
  const beban = ASPAL ? [[1, .40, .02, .5, .15], [2, .34, .03, 1, .25], [3, .12, .04, 1, .3], [e, .30, .05, 1, .35], [e * 2, .12, .08, 1, .4], [gd, .42, .06, rd, .35], [gd * 2, .20, .10, rd, .4], [gd * 3, .07, .12, sp, .4], [p, .16, .10, sp, .5]]
    : [[1, .34, .02, .5, .15], [2, .26, .03, 1, .25], [4, .14, .04, 1, .3], [e, .16, .06, 1, .4], [gd, .46, .05, rd, .35], [gd * 2, .30, .08, sp, .4], [gd * 3, .14, .10, rd, .45], [p, .34, .07, sp, .5], [p * 2, .13, .12, sp, .5]];
  const lepas = ASPAL ? [[1, .22, .03, .5, .2], [gd, .40, .09, rd, .5], [gd * 2, .16, .14, rd, .5], [p, .06, .12, sp, .6]] : [[1, .16, .03, .5, .2], [gd, .44, .08, rd, .55], [gd * 2, .24, .12, sp, .55], [p, .15, .10, sp, .65]];
  return { beban: pita(sr, beban, [[gd, .9, 3, .5], [p, .5, 2, .8]]), lepas: pita(sr, lepas, [[gd, 2.2, 4, .4], [p, 1, 2, .7]]), kerikil: kerikil(sr),
    plastik: ketuk(sr, [[610, .5, .020], [1130, .8, .016], [1740, .6, .012], [2660, .45, .008], [4100, .25, .005]], .12, .9), sasis: ketuk(sr, [[172, .9, .034], [318, .8, .026], [540, .55, .020], [905, .4, .014], [1510, .3, .009], [2480, .2, .006]], .2, .8) };
}
