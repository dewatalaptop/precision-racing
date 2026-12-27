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
