// Main bareng: isi pesan posisi & gerak mobil pemain lain. Tanpa DOM dan tanpa jaringan supaya bisa diuji di node.
// Tiap ponsel menghitung mobilnya sendiri; yang dikirim hanya 30 bita: waktu balapan, posisi, arah, laju, kemudi, kemajuan.
export const PANJANG = 30, VERSI_PAKET = 1;
const kl = (v, m) => { v = Math.round(v); return v < -m ? -m : v > m ? m : v || 0; }, asin = v => Math.asin(v < -1 ? -1 : v > 1 ? 1 : v), dekat = a => Math.atan2(Math.sin(a), Math.cos(a));
// 0 jenis(u8) 1 urutan balapan(u8) 2 ms(i32) 6 x z y(i16) 12 arah(i16) 14 angguk guling(i8) 16 vx vz vy(i16, cm/s) 22 putaran badan(i16) 24 kemudi gas(i8) 26 kemajuan(i32)
export function kemas(m, ms, ke) {
  const b = new DataView(new ArrayBuffer(PANJANG)); b.setUint8(0, 1); b.setUint8(1, ke & 255); b.setInt32(2, ms); b.setInt16(6, kl(m.p[0] * 500, 32767)); b.setInt16(8, kl(m.p[2] * 500, 32767)); b.setInt16(10, kl(m.p[1] * 1000, 32767)); b.setInt16(12, kl(dekat(m.yaw()) * 10000, 32767));
  b.setInt8(14, kl(asin(m.R[5]) * 80, 127)); b.setInt8(15, kl(asin(m.R[3]) * 80, 127)); b.setInt16(16, kl(m.v[0] * 100, 32767)); b.setInt16(18, kl(m.v[2] * 100, 32767)); b.setInt16(20, kl(m.v[1] * 100, 32767)); b.setInt16(22, kl(m.w[1] * 1000, 32767)); b.setInt8(24, kl((m.roda?.[0].st || 0) * 150, 127)); b.setInt8(25, kl((m.gas || 0) * 100, 127)); b.setInt32(26, m.prog | 0); return b.buffer;
}
export function buka(buf) {
  if (!buf || buf.byteLength !== PANJANG) return null; const b = new DataView(buf); if (b.getUint8(0) !== 1) return null; const s = { ke: b.getUint8(1), t: b.getInt32(2) / 1000, x: b.getInt16(6) / 500, z: b.getInt16(8) / 500, y: b.getInt16(10) / 1000, yaw: b.getInt16(12) / 10000, pt: b.getInt8(14) / 80, rl: b.getInt8(15) / 80, vx: b.getInt16(16) / 100, vz: b.getInt16(18) / 100, vy: b.getInt16(20) / 100, wy: b.getInt16(22) / 1000, st: b.getInt8(24) / 150, gas: b.getInt8(25) / 100, prog: b.getInt32(26) };
  return Math.abs(s.x) > 70 || Math.abs(s.z) > 70 || Math.hypot(s.vx, s.vz) > 40 ? null : s;
}
export const keTeks = buf => btoa(String.fromCharCode(...new Uint8Array(buf))), dariTeks = t => { try { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; } catch { return null; } };
export const MAJU = .4, HILANG = 1.5;   // detik: paling jauh menebak ke depan; sesudah HILANG mobil memudar
// Mobil lawan ditampilkan di tempatnya SEKARANG (bukan sedetik lalu): posisi terakhir diteruskan mengikuti laju & belokannya, lalu selisih tebakan dilunakkan supaya tidak meloncat.
export class Jejak {
  constructor() { this.reset(); }
  reset() { this.s = null; this.e = [0, 0, 0, 0, 0, 0]; this.tampil = null; this.umur = 9; }
  tebak(s, t) {
    const d = Math.max(-.2, Math.min(MAJU, t - s.t)), w = Math.max(-7, Math.min(7, s.wy)), k = w * d; let dx = s.vx * d, dz = s.vz * d;
    if (Math.abs(k) > 1e-3) { const a = Math.sin(k) / w, b = (1 - Math.cos(k)) / w; dx = s.vx * a + s.vz * b; dz = s.vz * a - s.vx * b; }   // melengkung searah belokan
    return [s.x + dx, s.y + Math.max(-.15, Math.min(.15, s.vy * d)), s.z + dz, s.yaw + k, s.pt, s.rl];
  }
  terima(s, t) {
    if (this.s && s.t <= this.s.t) return false; const lama = this.s && this.tebak(this.s, t).map((v, i) => v + this.e[i]); this.s = s; const b = this.tebak(s, t);
    if (lama) { this.e = lama.map((v, i) => i > 2 ? dekat(v - b[i]) : v - b[i]); if (Math.hypot(this.e[0], this.e[2]) > 3) this.e = [0, 0, 0, 0, 0, 0]; } this.tampil = b.map((v, i) => v + this.e[i]); return true;
  }
  langkah(t, dt) { if (!this.s) return null; const k = Math.exp(-dt * 9); this.e = this.e.map(v => v * k); this.umur = t - this.s.t; return this.tampil = this.tebak(this.s, t).map((v, i) => v + this.e[i]); }
  // letakkan mobil m pada hasil tebakan
  taruh(m, t, dt) {
    const q = this.langkah(t, dt); if (!q) return false; const s = this.s, [x, y, z, a, p, r] = q, cp = Math.cos(p) || 1e-6, sr = Math.max(-1, Math.min(1, Math.sin(r) / cp)), cr = Math.sqrt(1 - sr * sr), F = [Math.sin(a) * cp, Math.sin(p), Math.cos(a) * cp], L = [Math.cos(a), 0, -Math.sin(a)], U = [F[1] * L[2] - F[2] * L[1], F[2] * L[0] - F[0] * L[2], F[0] * L[1] - F[1] * L[0]];
    m.p[0] = x; m.p[1] = y; m.p[2] = z; for (let k = 0; k < 3; k++) { m.R[k * 3] = L[k] * cr + U[k] * sr; m.R[k * 3 + 1] = U[k] * cr - L[k] * sr; m.R[k * 3 + 2] = F[k]; }
    const diam = this.umur > MAJU + .1; m.v[0] = diam ? 0 : s.vx; m.v[1] = diam ? 0 : s.vy; m.v[2] = diam ? 0 : s.vz; m.vf = m.v[0] * F[0] + m.v[2] * F[2]; m.gas = s.gas; m.beban = Math.abs(s.gas) * .7; m.prog = Math.max(m.prog ?? -1e9, s.prog); if (s.prog < m.prog - 40) m.prog = s.prog;
    for (const w of m.roda) { w.om = m.vf / m.rr; w.a = (w.a + w.om * dt) % 6.2831853; w.st = w.sz > 0 ? s.st : 0; } return true;
  }
}
// ---- aturan ruang (murni, dipakai bersama tampilan & uji)
export const HURUF = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', MAKS = 5, BATAS_AKHIR = 60, BATAS_PUTUS = 20, PUTARAN = [3, 5, 10];
export const kodeAcak = (r = Math.random) => Array.from({ length: 4 }, () => HURUF[Math.floor(r() * HURUF.length)]).join(''), rapikanKode = s => String(s || '').toUpperCase().replace(/O/g, '0').replace(/[^0-9A-Z]/g, '').slice(0, 4), kodeSah = s => new RegExp(`^[${HURUF}]{4}$`).test(s);
export const acak = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// pembuat ruang baru bila yang lama hilang: pemain tersambung yang paling lama di ruang
export const penerus = p => Object.keys(p || {}).filter(k => p[k]?.o === 1).sort((a, b) => p[a].w - p[b].w || a - b)[0] ?? null;
// urutan: yang finis menurut waktu, yang masih jalan menurut kemajuan, yang gugur paling bawah
export const susun = L => [...L].sort((a, b) => { const g = q => q.gugur ? 2 : q.total ? 0 : 1; return g(a) - g(b) || (g(a) === 0 ? a.total - b.total : b.prog - a.prog) || a.k - b.k; });
