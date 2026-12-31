// Dunia: sirkuit, permukaan tanah (peta tinggi), dan letak rintangan. Satuan meter, skala asli.
import { T } from './trek.js';
export const S = 128, N = 1024, CELL = S / N, HALF = S / 2, HW = T.hw || 2.05;   // HW: setengah lebar lintasan
export const PIPE_R = 0.05;
export const PAGAR = { x0: -52, x1: 47, z0: -38, z1: 33.5 };
export const LAYAR = [[-3, -48, 0, 15], [57, 4, -Math.PI / 2, 12], [-61, 1, Math.PI / 2, 12]];   // layar besar di luar pagar: x, z, arah, lebar
const TRIBUN0 = [[-19, 34.9, Math.PI, 9], [18.5, 34.9, Math.PI, 9], ...(T.laut ? [] : [[25, -39.5, 0, 8]]), [-53.5, -21, Math.PI / 2, 7], [48.5, -20, -Math.PI / 2, 7]];   // tribun penonton di luar pagar: x, z depan, arah, lebar
export const TENDA = T.pembatas ? [-27, -22, -17, -12, -7, 8, 13, 18, 23].map(x => [x, 31.7]) : [[-10.6, 35.2], [-6.8, 35.2], [6.4, 35.2], [10.2, 35.2]];   // tenda paddock: di dalam pagar (touring) atau di belakangnya (off-road)

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
// derau sepanjang satu baris: hasil sama dengan noise(x0 + dx*i, y), tetapi sudut kisi hanya dihitung sekali per sel
export function barisDerau(out, x0, dx, y) {
  const j = Math.floor(y), g = y - j, v = g * g * (3 - 2 * g); let ip = NaN, a = 0, b = 0;
  for (let i = 0; i < out.length; i++) { const x = x0 + dx * i, ii = Math.floor(x); if (ii !== ip) { a = ii === ip + 1 ? b : hash(ii, j) * (1 - v) + hash(ii, j + 1) * v; b = hash(ii + 1, j) * (1 - v) + hash(ii + 1, j + 1) * v; ip = ii; } const f = x - ii, u = f * f * (3 - 2 * f); out[i] = a * (1 - u) + b * u; }
  return out;
}
export function acak(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const P = T.P;

// garis tengah: Catmull-Rom lalu disampel ulang tiap ±0,25 m
export const jalur = (() => {
  const raw = [];
  for (let i = 0; i < P.length; i++) {
    const [a, b, c, d] = [P[(i + P.length - 1) % P.length], P[i], P[(i + 1) % P.length], P[(i + 2) % P.length]];
    for (let k = 0; k < 60; k++) {
      const t = k / 60, t2 = t * t, t3 = t2 * t;
      raw.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  let L = 0; const cum = [0];
  for (let i = 1; i <= raw.length; i++) { const p = raw[i % raw.length], q = raw[i - 1]; L += Math.hypot(p[0] - q[0], p[1] - q[1]); cum.push(L); }
  const n = Math.round(L / .25), ds = L / n, x = new Float64Array(n), z = new Float64Array(n), yaw = new Float64Array(n), k = new Float64Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) { const s = i * ds; while (cum[j + 1] < s) j++; const t = (s - cum[j]) / (cum[j + 1] - cum[j]), p = raw[j], q = raw[(j + 1) % raw.length]; x[i] = p[0] + (q[0] - p[0]) * t; z[i] = p[1] + (q[1] - p[1]) * t; }
  for (let i = 0; i < n; i++) { const a = (i + 1) % n, b = (i + n - 1) % n; yaw[i] = Math.atan2(x[a] - x[b], z[a] - z[b]); }
  const kk = new Float64Array(n);
  for (let i = 0; i < n; i++) { let d = yaw[(i + 4) % n] - yaw[(i + n - 4) % n]; d = Math.atan2(Math.sin(d), Math.cos(d)); kk[i] = d / (8 * ds); }
  for (let i = 0; i < n; i++) { let s = 0; for (let q = -8; q <= 8; q++) s += kk[(i + q + n) % n]; k[i] = s / 17; }
  return { n, ds, L, x, z, yaw, k };
})();
const J = jalur;
export const dekat = (px, pz) => { let b = 0, bd = 1e9; for (let i = 0; i < J.n; i++) { const d = (J.x[i] - px) ** 2 + (J.z[i] - pz) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
export const sDekat = (px, pz) => dekat(px, pz) * J.ds;
export const S_MULAI = sDekat(2, 25);

// gundukan & lompatan sepanjang lintasan: u = jarak dari awal rintangan
const fitur = T.fitur(ramp).map(([x, z, geser, L, f, laju, jauh]) => ({ s: sDekat(x, z) + geser, L, f, laju, jauh }));
function ramp(u, a, b, c, h) { if (u <= 0 || u >= a + b + c) return 0; if (u < a) return h * Math.pow(u / a, 1.25); if (u < a + b) return h * (1 - .06 * Math.sin((u - a) / b * Math.PI)); const t = (u - a - b) / c; return h * (1 - t * t * (3 - 2 * t)); }
// bukit [x, z, lebar, tinggi, jari-jari cincin] dan laut di luar pagar utara (tanah turun ke bawah permukaan air)
const BK = T.bukit || null, bentukLain = BK || T.laut ? (x, z, h) => { if (BK) for (const [a, b, r, t, c] of BK) { const d = Math.hypot(x - a, z - b) - (c || 0); if (!(c && d < -r * 3)) h += t * Math.exp(-d * d / (r * r)) * (c ? sm(c - 2.4, c - .6, d + c) : 1); } return T.laut ? h + (-1.1 - h) * sm(PAGAR.z0 - .4, PAGAR.z0 - 5.5, z + (noise(x * .13, 7) - .5) * 1.6) : h; } : null;
/* permukaan air kubangan: AIR_Y */ const dasar = (x, z) => { const tepi = sm(62, 46, Math.hypot(x, z * 1.15)); let h = ((noise(x / 17 + 9, z / 17 + 4) - .5) * T.dasar[0] + (noise(x / 7 + 3, z / 7 + 8) - .5) * T.dasar[1]) * tepi, K = T.kubangan; if (bentukLain) h = bentukLain(x, z, h); if (!K) return h; const d = Math.hypot(x - K[0], z - K[1]) + (noise(x * .5, z * .5) - .5) * 1.4; return h + (AIR_Y - .16 - h) * sm(K[2] + 2.6, K[2] - 1.6, d); };
export const AIR_Y = -.32;

const profil = new Float64Array(J.n);
for (let i = 0; i < J.n; i++) {
  const s = i * J.ds; let h = 0;
  for (const f of fitur) { const u = (s - f.s + J.L) % J.L; if (u < f.L) h += f.f(u); }
  profil[i] = h;
}
const dasarJ = new Float64Array(J.n);
{ const t = new Float64Array(J.n); for (let i = 0; i < J.n; i++) t[i] = dasar(J.x[i], J.z[i]) * .8; for (let i = 0; i < J.n; i++) { let s = 0; for (let q = -10; q <= 10; q++) s += t[(i + q + J.n) % J.n]; dasarJ[i] = s / 21; } }

// pipa bergelombang: sisi dalam tikungan, plus potongan di beberapa lintasan lurus
const pipaL = new Uint8Array(J.n), pipaR = new Uint8Array(J.n);
for (let i = 0; i < J.n; i++) {
  let km = 0; for (let q = -14; q <= 14; q++) km += J.k[(i + q + J.n) % J.n]; km /= 29;
  if (T.aspal) continue; if (km > .045) pipaL[i] = 1; if (km < -.045) pipaR[i] = 1;
  const s = i * J.ds; if (Math.abs(km) < .02 && (s % 14) < 6 && profil[i] < .01) { (Math.floor(s / 14) % 2 ? pipaL : pipaR)[i] = 1; }
}
export { pipaL, pipaR, profil };

export const tinggi = new Float32Array(N * N), lat = new Float32Array(N * N).fill(99), sepanjang = T.aspal ? new Float32Array(N * N) : null, kerb = T.aspal ? new Uint8Array(N * N) : null;
const pp = new Uint8Array(N * N);
// dalam fungsi (bukan tingkat modul) supaya dipercepat mesin JS: ini bagian termahal saat memuat
(function medan(tinggi, lat, pp, J, profil, dasarJ, pipaL, pipaR, N, CELL, HALF, HW, K, D0, D1, DR, MR) {
  const near = new Int32Array(N * N).fill(-1), d2 = new Float32Array(N * N).fill(1e9), R = 5.5, rc = Math.ceil(R / CELL), n = J.n, Jx = J.x, Jz = J.z, Jk = J.k, sn = J.yaw.map(Math.sin), cs = J.yaw.map(Math.cos);
  const cap = i => { const ci = Math.round((Jx[i] + HALF) / CELL), cj = Math.round((Jz[i] + HALF) / CELL); for (let b = -rc; b <= rc; b++) { const zz = (cj + b) * CELL - HALF - Jz[i], zz2 = zz * zz; let o = (cj + b) * N + ci - rc, xx = (ci - rc) * CELL - HALF - Jx[i]; for (let a = -rc; a <= rc; a++, o++, xx += CELL) { const d = xx * xx + zz2; if (d < d2[o]) { d2[o] = d; near[o] = i; } } } };
  for (let i = 0; i < n; i++) cap(i);
  const b17 = new Float64Array(N), b7 = new Float64Array(N), b2 = new Float64Array(N);
  const baris = j => {
    const z = j * CELL - HALF; barisDerau(b17, -HALF / 17 + 9, CELL / 17, z / 17 + 4); barisDerau(b7, -HALF / 7 + 3, CELL / 7, z / 7 + 8); barisDerau(b2, -HALF * 1.9, CELL * 1.9, z * 1.9);
    for (let i = 0; i < N; i++) {
      const o = j * N + i, x = i * CELL - HALF, q = near[o]; let h = K && Math.hypot(x - K[0], z - K[1]) < K[2] + 3.5 ? dasar(x, z) : ((b17[i] - .5) * D0 + (b7[i] - .5) * D1) * sm(62, 46, Math.sqrt(x * x + z * z * 1.3225)), ubah = !(K && Math.hypot(x - K[0], z - K[1]) < K[2] + 3.5); if (bentukLain && ubah) h = bentukLain(x, z, h);
      if (q >= 0) {
        const fx = sn[q], fz = cs[q], dx = x - Jx[q], dz = z - Jz[q], t = clamp((dx * fx + dz * fz) / J.ds, -1, 1), l = dx * fz - dz * fx, q2 = (q + (t > 0 ? 1 : n - 1)) % n, w = Math.abs(t), w1 = 1 - w, a = Math.abs(l);
        lat[o] = l; if (DR) { sepanjang[o] = (q + t) * J.ds; let km = 0; for (let e = -7; e <= 7; e++) km += Jk[(q + e + n) % n]; let ke = 0; for (let e = 22; e <= 44; e++) ke += Jk[(q - e + n * 2) % n]; if (km / 15 * Math.sign(l) > .07 || (ke / 23 * -Math.sign(l) > .075 && Math.abs(km / 15) < .07)) kerb[o] = 1; /* sisi dalam tikungan & sisi luar di pintu keluarnya */ } if (l > 0 ? pipaL[q] : pipaR[q]) pp[o] = 1;
        const k = Jk[q] * w1 + Jk[q2] * w, tilt = clamp(k * 1.5, -.2, .2) * MR, tp = DR ? 2 : .3;
        let ht = dasarJ[q] * w1 + dasarJ[q2] * w + (profil[q] * w1 + profil[q2] * w) * sm(HW + .95, HW + .1, a) - tilt * clamp(l, -HW - tp, HW + tp);
        if (l * k < 0 && !DR) ht += .24 * sm(1.1, 2.5, a) * Math.min(1, Math.abs(k) * 7) * sm(4.2, 2.9, a);
        const m = (DR ? sm(HW + 4.5, HW + 2, a) : sm(HW + 2.9, HW + .35, a)); h = h * (1 - m) + ht * m;
        if (a > HW) h += (b2[i] - .5) * .09 * (DR ? sm(HW + 1.9, HW + 3, a) : sm(HW, HW + 1, a));
      } else h += (b2[i] - .5) * .09;
      tinggi[o] = h;
    }
  };
  for (let j = 0; j < N; j++) baris(j);
})(tinggi, lat, pp, J, profil, dasarJ, pipaL, pipaR, N, CELL, HALF, HW, T.kubangan, T.dasar[0], T.dasar[1], T.aspal, T.miring ?? 1);
const bil = (A, x, z) => { let u = (x + HALF) / CELL, v = (z + HALF) / CELL; u = u < 0 ? 0 : u > N - 1.001 ? N - 1.001 : u; v = v < 0 ? 0 : v > N - 1.001 ? N - 1.001 : v; const i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * N + i; return (A[o] * (1 - f) + A[o + 1] * f) * (1 - g) + (A[o + N] * (1 - f) + A[o + N + 1] * f) * g; };
export const tinggiDi = (x, z) => bil(tinggi, x, z);
const sel = (x, z) => clamp(Math.round((z + HALF) / CELL), 0, N - 1) * N + clamp(Math.round((x + HALF) / CELL), 0, N - 1);
export const latDi = (x, z) => lat[sel(x, z)] > 90 ? 99 : bil(lat, x, z);
export const GERIGI = { t: .003, f: 26 };   // tinggi (m) dan kerapatan gerigi kerb, gelombang ±24 cm
// permukaan untuk fisika: tanah + pipa + tekstur kasar halus
export function tanah(x, z) {
  let h = bil(tinggi, x, z); const o = sel(x, z), l0 = Math.abs(lat[o]);
  if (pp[o] && l0 > HW - .2 && l0 < HW + .2) { const d = Math.abs(bil(lat, x, z)) - HW, q = PIPE_R * PIPE_R - d * d; if (q > 0) h += Math.sqrt(q) + .012; }
  if (T.aspal && kerb[o] && l0 > HW - .2 && l0 < HW + .45) { const l = Math.abs(bil(lat, x, z)); h += GERIGI.t * clamp((l - HW + .03) * 12, 0, 1) * clamp((HW + .42 - l) * 8, 0, 1) * (.5 + .5 * Math.sin(bil(sepanjang, x, z) * GERIGI.f)); }   // gerigi kerb: terasa di suspensi, sedikit mengurangi cengkeraman
  if (T.aspal) return l0 > HW + .3 ? h + (noise(x * 9, z * 9) - .5) * .014 * Math.min(1, (l0 - HW - .3) * 3) : h; /* rumput bergelombang halus, aspal rata */
  return h + (l0 > HW + .25 ? (noise(x * 9, z * 9) - .5) * .02 : (noise(x * 7, z * 7) - .5) * .005);
}
// 0 lintasan padat, 1 tanah gembur, 2 rumput. Aspal: batasnya persis tepi yang digambar di gl.js (kerb sedikit lebih lebar), sesudah itu langsung rumput
export const diKerb = (x, z) => { if (!kerb || !kerb[sel(x, z)]) return 0; const l = Math.abs(bil(lat, x, z)); return l > HW && l < HW + .35 ? 1 : 0; };
export const permukaan = T.aspal ? (x, z) => { const o = sel(x, z); return Math.abs(lat[o] > 90 ? 99 : bil(lat, x, z)) < HW + (kerb[o] ? .3 : .24) ? 0 : 2; } : (x, z) => { const a = Math.abs(lat[sel(x, z)]); return a < HW + .1 ? 0 : a < HW + .9 ? 1 : 2; };

// ---- benda diam: {jenis,x,z,yaw,r,h,...}; r = jari-jari tabrakan
export const POHON = { rimba: .24, akasia: .17, kelapa: .15, cemara: .2, sakura: .2 };   // jenis berbatang -> jari-jari tabrakan
const diAir = (x, z) => T.laut && z < PAGAR.z0 - .5 || T.kubangan && Math.hypot(x - T.kubangan[0], z - T.kubangan[1]) < T.kubangan[2] + 1.2;
export const benda = [], flora = [];
{
  const rnd = acak(77), tambah = (jenis, x, z, r, h, o = {}) => benda.push({ jenis, x, z, r, h, yaw: rnd() * 6.28, s: 1, y: tinggiDi(x, z), ...o });
  // ban mobil bekas ditanam di sisi luar tikungan tajam
  if (T.ban) for (let i = 0; i < J.n; i += 5) { const k = J.k[i]; if (Math.abs(k) > .115) { const sd = -Math.sign(k), d = (HW + 1.15) * sd; const x = J.x[i] + Math.cos(J.yaw[i]) * d, z = J.z[i] - Math.sin(J.yaw[i]) * d; if (Math.abs(latDi(x, z)) > HW + .7 && benda.every(b => Math.hypot(b.x - x, b.z - z) > .72)) tambah('ban', x, z, .32, .2, { yaw: J.yaw[i] }); } }
  // bal jerami di titik pengereman
  for (const [px, pz, sd] of T.jerami) { const i = dekat(px, pz); for (let q = 0; q < 2; q++) { const d = sd * (HW + 1.9), a = (i + q * 5) % J.n, x = J.x[a] + Math.cos(J.yaw[a]) * d, z = J.z[a] - Math.sin(J.yaw[a]) * d; if (Math.abs(latDi(x, z)) > HW + 1.1) tambah('jerami', x, z, .42, .45, { yaw: J.yaw[a] + (q ? .12 : -.05) }); } }
  if (T.ban) for (let i = 10; i < J.n; i += 36) { const sd = i % 72 < 36 ? 1 : -1, d = sd * (HW + .55), x = J.x[i] + Math.cos(J.yaw[i]) * d, z = J.z[i] - Math.sin(J.yaw[i]) * d; if (Math.abs(latDi(x, z)) > HW + .3 && benda.every(b => Math.hypot(b.x - x, b.z - z) > .7)) tambah('kerucut', x, z, .07, .2, { yaw: rnd() * 6 }); }
  let c = 0; while (c < T.batu) { const x = -51 + rnd() * 97, z = -37 + rnd() * 69; const a = Math.abs(latDi(x, z)); if (a < HW + 1.2 || (Math.abs(x) < 5 && z > 28)) continue; const s = .07 + Math.pow(rnd(), 3) * .5; if (a < HW + 1.4 + s || diAir(x, z)) continue; tambah('batu', x, z, s * .85, s * .8, { s }); c++; }
  const lepas = (x, z, j) => benda.every(b => Math.hypot(b.x - x, b.z - z) > j + b.r), petak = (n, jr, f) => { for (let q = 0, m = 0; q < n * 60 && m < n; q++) { const x = PAGAR.x0 + 1 + rnd() * (PAGAR.x1 - PAGAR.x0 - 2), z = PAGAR.z0 + 1 + rnd() * (PAGAR.z1 - PAGAR.z0 - 2); if (Math.abs(latDi(x, z)) < HW + jr || (Math.abs(x) < 6 && z > 27) || diAir(x, z) || !lepas(x, z, jr * .4)) continue; f(x, z); m++; } };
  // batang rebah di sisi luar tikungan: beberapa lingkaran tabrakan sepanjang batang
  for (const [px, pz, sd] of T.batang || []) { const i = dekat(px, pz), d = sd * (HW + 1.5), x = J.x[i] + Math.cos(J.yaw[i]) * d, z = J.z[i] - Math.sin(J.yaw[i]) * d, y = J.yaw[i] + (rnd() - .5) * .3; if (Math.abs(latDi(x, z)) < HW + 1.1) continue; const pj = 1.5 + rnd() * .7; for (let q = -4; q <= 4; q++) tambah(q ? 'maya' : 'batang', x + Math.sin(y) * q / 4 * pj, z + Math.cos(y) * q / 4 * pj, .24, .42, { yaw: y, pj }); }
  petak(T.tunggul || 0, 1.3, (x, z) => tambah('tunggul', x, z, .3, .42)); petak(T.rayap || 0, 1.5, (x, z) => { const s = .6 + rnd() * .8; tambah('rayap', x, z, .34 * s, 1.1 * s, { s }); });
  // flora: pohon berbatang ikut bertabrakan
  for (const f of T.flora) { const ada = []; for (let q = 0; q < f.n * 50 && ada.length < f.n; q++) { const lr = POHON[f.t] ? 9 : 1, x = PAGAR.x0 - lr + rnd() * (PAGAR.x1 - PAGAR.x0 + lr * 2), z = PAGAR.z0 - lr + rnd() * (PAGAR.z1 - PAGAR.z0 + lr * 2), a = Math.abs(latDi(x, z)), s = f.s[0] + Math.pow(rnd(), 1.4) * (f.s[1] - f.s[0]); if (a < HW + f.hindar * (.7 + .3 * s) || diAir(x, z) || Math.hypot(x * .7, z - 31) < (lr > 1 ? 7.5 : 4)) continue; if (T.aspal && lr > 1 && z > -35 && z < 34 && x > -49 && x < 45) continue; /* pandangan dari panggung pilot tetap bersih */ if (lr === 1 && noise(x * .22 + 60, z * .22) < .42) continue; if (ada.some(o => Math.hypot(o.x - x, o.z - z) < f.jr * (.75 + .25 * s)) || !lepas(x, z, lr > 1 ? .5 : .1)) continue; const o = { t: f.t, x, z, y: tinggiDi(x, z) - .03, s, yaw: rnd() * 6.283, w: rnd() }; ada.push(o); flora.push(o); }
    // pohon di luar pagar yang menutupi layar besar tidak ditanam (yang di dalam pagar tidak disentuh supaya lintasan tetap sama)
    const luarPagar = o => o.x < PAGAR.x0 || o.x > PAGAR.x1 || o.z < PAGAR.z0 || o.z > PAGAR.z1, tutup = o => luarPagar(o) && LAYAR.some(([x, z, y, w]) => { const dx = o.x - x, dz = o.z - z, a = dx * Math.cos(y) - dz * Math.sin(y), d = dx * Math.sin(y) + dz * Math.cos(y); return Math.abs(a) < w / 2 + 2.4 && d > -2.6 && d < 14; });
    for (let i = ada.length; i--;) if (tutup(ada[i])) { flora.splice(flora.indexOf(ada[i]), 1); ada.splice(i, 1); }
    // begitu juga di tapak tribun & tenda; angka acaknya tetap dipakai supaya letak benda lain tidak bergeser
    const tapak = o => luarPagar(o) && (TRIBUN0.some(([x, z, y, w]) => { const dx = o.x - x, dz = o.z - z, a = dx * Math.cos(y) - dz * Math.sin(y), d = dx * Math.sin(y) + dz * Math.cos(y); return Math.abs(a) < w / 2 + 1.4 && d > -4.6 && d < 2.5; }) || TENDA.some(([x, z]) => Math.hypot(o.x - x, o.z - z) < 2.6));
    for (const o of ada) if (POHON[f.t]) { if (tapak(o)) { flora.splice(flora.indexOf(o), 1); rnd(); } else tambah('pohon', o.x, o.z, POHON[f.t] * o.s, 6); } }
  // payung pantai mengelilingi laguna, batu belerang di tepi danau kawah
  if (T.laut) for (let i = 0; i < 9; i++) { const K = T.kubangan, a = i * .698 + .2, x = K[0] + Math.cos(a) * (K[2] + 2.9), z = K[1] + Math.sin(a) * (K[2] + 2.1); if (Math.abs(latDi(x, z)) > HW + 1.6 && lepas(x, z, .8)) tambah('payung', x, z, .07, 2.2, { w: i }); }
  if (T.belerang) for (let i = 0; i < 46; i++) { const K = T.kubangan, a = i * .1366 * 1.0 + rnd() * .1, q = K[2] + .2 + rnd() * 2.2, x = K[0] + Math.cos(a) * q, z = K[1] + Math.sin(a) * q, s = .12 + rnd() ** 2 * .42; if (Math.abs(latDi(x, z)) > HW + 1.4 + s) tambah('batu', x, z, s * .85, s * .8, { s, kuning: .55 + rnd() * .45 }); }
  for (const x of [-2.3, 2.3]) for (const z of [30.2, 32.4]) tambah('tiang', x, z, .07, 3);
}
export const TRIBUN = TRIBUN0.map(([x, z, a, w]) => { const c = Math.cos(a), s = Math.sin(a); let y = -9; for (const p of [-1, 0, 1]) for (const q of [.4, -1.4, -3]) y = Math.max(y, tinggiDi(x + p * w / 2 * c + q * s, z - p * w / 2 * s + q * c)); return [x, z, a, w, y]; });   // + tinggi dasar
// tiang lampu sorot sirkuit malam: berselang-seling di luar dinding [x, z, arah ke lintasan]
export const LAMPU = T.malam ? (() => { const o = []; for (let q = 0; q < 24; q++) { const i = Math.round((q + .5) / 24 * J.n) % J.n; for (const s of q % 2 ? [1, -1] : [-1, 1]) { const d = s * (T.pembatas + .75), x = J.x[i] + Math.cos(J.yaw[i]) * d, z = J.z[i] - Math.sin(J.yaw[i]) * d, l = Math.abs(latDi(x, z)); if (l > T.pembatas + .45 && Math.hypot(x, z - 31) > 6 && z > PAGAR.z0 + .5) { o.push([x, z, Math.atan2(J.x[i] - x, J.z[i] - z), tinggiDi(x, z)]); break; } } } return o; })() : [];
// garis balap: garis tengah yang diregangkan di dalam lebar lintasan
export const garis = (() => {
  const st = 4, n = Math.floor(J.n / st), o = new Float64Array(n), M = T.aspal ? HW - .75 : 1.35, X = new Float64Array(n), Z = new Float64Array(n), cs = new Float64Array(n), sn = new Float64Array(n), px = i => X[i] + cs[i] * o[i], pz = i => Z[i] - sn[i] * o[i];
  for (let i = 0; i < n; i++) { X[i] = J.x[i * st]; Z[i] = J.z[i * st]; cs[i] = Math.cos(J.yaw[i * st]); sn[i] = Math.sin(J.yaw[i * st]); }
  const rapat = () => { for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, mx = (px(a) + px(b)) / 2 - px(i), mz = (pz(a) + pz(b)) / 2 - pz(i); o[i] = clamp(o[i] + (mx * cs[i] - mz * sn[i]) * .9, -M, M); } }; for (let it = 0; it < 500; it++) rapat();
  const x = new Float64Array(n), z = new Float64Array(n), k = new Float64Array(n), v = new Float64Array(n), ds = J.ds * st;
  for (let i = 0; i < n; i++) { x[i] = px(i); z[i] = pz(i); }
  for (let i = 0; i < n; i++) { const a = (i + n - 2) % n, b = (i + 2) % n; let d = Math.atan2(x[b] - x[i], z[b] - z[i]) - Math.atan2(x[i] - x[a], z[i] - z[a]); d = Math.atan2(Math.sin(d), Math.cos(d)); k[i] = d / (2 * ds); }
  for (let i = 0; i < n; i++) v[i] = Math.min(T.vMaks || 17, Math.sqrt((T.lat || 7.2) / Math.max(.02, Math.abs(k[i]))));
  // batas kecepatan di rintangan supaya pendaratan pas
  for (const f of fitur) { const a = Math.floor(((f.s % J.L + J.L) % J.L) / ds); for (let q = -3; q < f.jauh / ds; q++) v[(a + q + n) % n] = Math.min(v[(a + q + n) % n], f.laju); }
  for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) { const b = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[b] ** 2 + 2 * (T.rem || 5.2) * ds)); }
  return { n, ds, x, z, k, v, st };
})();
export const PILOT = [0, tinggiDi(0, 31.3) + 8.2, 31.5];   // mata pemain di panggung pilot
