// Kejar waktu: rekaman hantu, selisih langsung, sektor, medali. Tanpa DOM supaya bisa diuji di node.
import { jalur as J, S_MULAI, HW } from './dunia.js';
import { ID, ASPAL, PEMULA } from './trek.js';
import { MEDALI } from './medali.js';
export const MUSIM = 1, KELAS = ID + '-' + MUSIM;   // naikkan MUSIM bila fisika/trek berubah sehingga waktu lama tidak sebanding (samakan dengan firestore.rules)
export const HZ = 10, SEKTOR = 3, NAMA_MEDALI = ['Perunggu', 'Perak', 'Emas', 'Platinum'], sIdx = Math.round(S_MULAI / J.ds) % J.n;
export const semuaTarget = k => MEDALI[k] || [], target = semuaTarget(KELAS), AWAL = { mundur: ASPAL ? 28 : 22, laju: PEMULA ? 7 : ASPAL ? 9 : 6 };   // mulai menggelinding sebelum garis
export const medali = ms => { let k = -1; target.forEach((t, i) => { if (ms <= t) k = i; }); return k; };
export const batasLuar = HW + (ASPAL ? 2.2 : 1.6);
// memotong jalan = selama di luar lintasan, kemajuan di lintasan jauh lebih besar daripada jarak yang ditempuh. Sekadar melebar tidak membatalkan putaran.
export class Potong { mulai() { this.maju = this.tempuh = 0; this.batal = false; this.p = null; } langkah(m, majuM) { if (this.p && m.jauh > batasLuar) { this.maju += majuM; this.tempuh += Math.hypot(m.p[0] - this.p[0], m.p[2] - this.p[2]); if (this.maju > this.tempuh * 1.25 + 3) this.batal = true; } else if (this.p && m.jauh < HW) this.maju = this.tempuh = 0; this.p = [...m.p]; return this.batal; } }
// waktu tepat melewati garis (ketelitian milidetik, tidak tergantung bingkai per detik)
export function lewat(m, i, t) { const s = Math.sin(J.yaw[i]), c = Math.cos(J.yaw[i]), e = (m.p[0] - J.x[i]) * s + (m.p[2] - J.z[i]) * c, v = m.v[0] * s + m.v[2] * c; return t - (v > .5 ? Math.max(-.05, Math.min(.08, e / v)) : 0); }
const asin = v => Math.asin(v < -1 ? -1 : v > 1 ? 1 : v);
export class Perekam {
  constructor() { this.a = []; this.n = 0; }
  mulai() { this.a.length = 0; this.n = 0; }
  catat(m, t, batas = t) { while (this.n / HZ <= batas && this.n < 6000) { const d = t - this.n / HZ; this.isi(m, d > .1 ? .1 : d); this.n++; } }
  isi(m, d) { this.a.push(m.p[0] - m.v[0] * d, m.p[1] - m.v[1] * d, m.p[2] - m.v[2] * d, m.yaw(), asin(m.R[5]), asin(m.R[3])); }
  selesai(m, t, tGaris) { this.catat(m, t, tGaris); this.isi(m, t - tGaris); return kemas(this.a); }
}
// 6 angka per contoh -> 10 bita: x, y, z, arah (int16), angguk & guling (int8)
export function kemas(a) { const n = a.length / 6, b = new DataView(new ArrayBuffer(n * 10)), k = (v, m) => Math.max(-m, Math.min(m, Math.round(v))); for (let i = 0; i < n; i++) { const o = i * 10, q = i * 6; b.setInt16(o, k(a[q] * 500, 32767)); b.setInt16(o + 2, k(a[q + 1] * 1000, 32767)); b.setInt16(o + 4, k(a[q + 2] * 500, 32767)); b.setInt16(o + 6, k(Math.atan2(Math.sin(a[q + 3]), Math.cos(a[q + 3])) * 10000, 32767)); b.setInt8(o + 8, k(a[q + 4] * 80, 127)); b.setInt8(o + 9, k(a[q + 5] * 80, 127)); } let s = ''; for (const v of new Uint8Array(b.buffer)) s += String.fromCharCode(v); return btoa(s); }
export class Hantu {
  constructor(d, ms, info = {}) { const s = atob(d), n = this.n = Math.floor(s.length / 10), b = new DataView(new ArrayBuffer(s.length)); for (let i = 0; i < s.length; i++) b.setUint8(i, s.charCodeAt(i)); this.a = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const o = i * 10, q = i * 6; this.a[q] = b.getInt16(o) / 500; this.a[q + 1] = b.getInt16(o + 2) / 1000; this.a[q + 2] = b.getInt16(o + 4) / 500; this.a[q + 3] = b.getInt16(o + 6) / 10000; this.a[q + 4] = b.getInt8(o + 8) / 80; this.a[q + 5] = b.getInt8(o + 9) / 80; } this.ms = ms; Object.assign(this, info); this.sah = this.susun(); }
  waktu(i) { return Math.min(i / HZ, this.ms / 1000); }
  // waktu tiba di tiap titik lintasan + pemeriksaan kewajaran: menempuh seluruh putaran, tidak meloncat, tidak di luar lintasan
  susun() {
    const T = this.t = new Float32Array(J.n + 1).fill(-1), a = this.a; if (this.n < 20 || Math.abs((this.n - 2) / HZ - this.ms / 1000) > .15) return false; let ix = sIdx, prog = 0, pt = 0, lama = 0, jauh = false; T[0] = 0;
    for (let i = 0; i < this.n; i++) { const x = a[i * 6], z = a[i * 6 + 2]; if (i) { const d = Math.hypot(x - a[i * 6 - 6], z - a[i * 6 - 4]); if (d > 3.2) return false; } let b = 1e9, bi = 0; for (let q = -20; q <= (jauh ? 130 : 26); q++) { const k = (ix + q + J.n * 2) % J.n, d = (J.x[k] - x) ** 2 + (J.z[k] - z) ** 2; if (d < b) { b = d; bi = q; } } if (b > 196) return false; jauh = b > 16; ix = (ix + bi + J.n) % J.n; prog += bi; const t = this.waktu(i); if (prog > pt) { for (let k = pt + 1; k <= prog && k <= J.n; k++) T[k] = lama + (t - lama) * (k - pt) / (prog - pt); pt = prog; } lama = t; }
    if (pt < J.n - 4) return false; for (let k = 1; k <= J.n; k++) if (T[k] < 0) T[k] = this.ms / 1000; T[J.n] = this.ms / 1000; return true;
  }
  selisih(prog, t) { return t - this.t[Math.max(0, Math.min(J.n, prog))]; }
  // letakkan mobil hantu pada waktu t; mengembalikan false bila belum mulai / sudah selesai
  taruh(m, t, dt) {
    if (t < 0 || t > this.ms / 1000) return false; const a = this.a, i = Math.min(this.n - 2, Math.floor(t * HZ)), t0 = this.waktu(i), t1 = Math.max(t0 + .001, this.waktu(i + 1)), h = t1 - t0, f = Math.min(1, (t - t0) / h), o = i * 6, G = (q, k) => a[Math.max(0, Math.min(this.n - 1, q)) * 6 + k];
    const f2 = f * f, f3 = f2 * f, v = [0, 0, 0]; for (let k = 0; k < 3; k++) { const p0 = a[o + k], p1 = a[o + 6 + k], m0 = i ? (p1 - G(i - 1, k)) / 2 : p1 - p0, m1 = i < this.n - 3 ? (G(i + 2, k) - p0) / 2 : p1 - p0; m.p[k] = (2 * f3 - 3 * f2 + 1) * p0 + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * p1 + (f3 - f2) * m1; v[k] = (p1 - p0) / h; }
    let d = a[o + 9] - a[o + 3]; d = Math.atan2(Math.sin(d), Math.cos(d)); const y = a[o + 3] + d * f, p = a[o + 4] + (a[o + 10] - a[o + 4]) * f, r = a[o + 5] + (a[o + 11] - a[o + 5]) * f, cp = Math.cos(p) || 1e-6, sr = Math.max(-1, Math.min(1, Math.sin(r) / cp)), cr = Math.sqrt(1 - sr * sr), F = [Math.sin(y) * cp, Math.sin(p), Math.cos(y) * cp], L = [Math.cos(y), 0, -Math.sin(y)], U = [F[1] * L[2] - F[2] * L[1], F[2] * L[0] - F[0] * L[2], F[0] * L[1] - F[1] * L[0]];
    for (let k = 0; k < 3; k++) { m.R[k * 3] = L[k] * cr + U[k] * sr; m.R[k * 3 + 1] = U[k] * cr - L[k] * sr; m.R[k * 3 + 2] = F[k]; } m.v = v; m.vf = Math.hypot(v[0], v[2]); const st = m.vf > 1 ? Math.max(-.4, Math.min(.4, d / h * .27 / m.vf)) : 0; for (const w of m.roda) { w.a = (w.a + m.vf / m.rr * dt) % 6.2831853; w.st = w.sz > 0 ? st : 0; } return true;
  }
}
// waktu per sektor dari catatan lewat
export const batasSektor = k => Math.round(J.n * k / SEKTOR);
export const fmt3 = ms => { ms = Math.round(ms); return `${Math.floor(ms / 60000)}:${(ms % 60000 / 1000).toFixed(3).padStart(6, '0')}`; }, beda = ms => `${ms < 0 ? '−' : '+'}${(Math.abs(ms) / 1000).toFixed(3)}`;
