// Mengubah tombol nyala/mati menjadi gerakan jempol yang halus: servo mengalir, sudut mengecil saat kencang, gas naik bertahap.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export class Halus {
  constructor() { this.st = 0; this.gas = 0; }
  langkah(dt, arah, gas, v) {   // arah: +1 kiri, -1 kanan; gas: +1 gas, -1 rem
    const maks = 1 - .42 * clamp((Math.abs(v) - 4) / 9, 0, 1), t = arah * maks, balik = t === 0 || t * this.st < 0;
    this.st += clamp(t - this.st, -dt * (balik ? 12 : 8), dt * (balik ? 12 : 8));
    if (gas === 0 || gas * this.gas < 0) this.gas = 0; if (gas < 0) gas = -.65; else gas *= .74; if (gas) this.gas += clamp(gas - this.gas, -dt * 3.2, dt * 3.2); if (gas > 0) this.gas = Math.max(this.gas, .3);
    return [this.st, this.gas];
  }
}
