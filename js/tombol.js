import { jalur as J, garis as G, latDi } from './dunia.js';
// Mengubah tombol nyala/mati menjadi gerakan jempol yang halus: servo mengalir, sudut mengecil saat kencang, gas naik bertahap.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export class Halus {
  constructor() { this.st = 0; this.gas = 0; }
  langkah(dt, arah, gas, v) {   // arah: +1 kiri, -1 kanan; gas: +1 gas, -1 rem
    const maks = 1 - .6 * clamp((Math.abs(v) - 3) / 8, 0, 1), t = arah * maks, balik = t === 0 || t * this.st < 0;
    this.st += clamp(t - this.st, -dt * (balik ? 9 : 4.2), dt * (balik ? 9 : 4.2));
    if (gas === 0 || gas * this.gas < 0) this.gas = 0; if (gas < 0) gas = -.65; if (gas) this.gas += clamp(gas - this.gas, -dt * 3.2, dt * 3.2); if (gas > 0) this.gas = Math.max(this.gas, .3);
    return [this.st, this.gas];
  }
}
// bantuan jalur: menuntun kemudi mengikuti lintasan & menahan gas sebelum tikungan. kuat 0..1; pemain tetap memegang kendali.
export function bantu(m, ix, st, gas, kuat) {
  if (kuat <= 0) return [st, gas]; const v = m.vf, l = latDi(m.p[0], m.p[2]);
  const a = (ix + Math.round((.8 + Math.max(0, v) * .27) / J.ds)) % J.n; let e = J.yaw[a] - clamp(l, -2.5, 2.5) * .28 - m.yaw(); e = Math.atan2(Math.sin(e), Math.cos(e));
  const searah = Math.abs(e) < 1.25 && Math.abs(l) < 5; // di dekat tepi, tekanan yang mengarah keluar dilemahkan
  if (l * st > 0) st *= 1 - kuat * clamp((Math.abs(l) - .6) / 1.1, 0, 1);
  if (searah && v > .8) { const t = clamp(e * 1.9 - m.w[1] * .05, -1, 1); st = clamp(st * (1 - .45 * kuat) + t * kuat * (1 - .55 * Math.min(1, Math.abs(st))), -1, 1); }
  const vl = G.v[Math.round((ix + v * .12 / J.ds) / G.st + 1) % G.n] * (Math.abs(l) > 2.2 ? .72 : .85) + (1 - kuat) * 3;
  if (gas > 0) { if (m.udara > .06) gas = Math.min(gas, clamp(.3 - m.R[5] * 2, 0, .8)); else { gas = Math.min(gas, clamp(vl / 18.5 + (vl - v) * .2, 0, 1)); if (v > vl + 1.2) gas = clamp((vl - v) * .16, -.6, 0); } }
  else if (gas === 0 && searah && v > vl + 2.5) gas = -.25 * kuat; return [st, gas];
}
