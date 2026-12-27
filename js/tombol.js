// Mengubah tombol nyala/mati menjadi gerakan jempol yang halus: servo mengalir, sudut mengecil saat kencang, gas naik bertahap.
import { DRIFT } from './trek.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const SD = { isi: 5.45, lepas: 10, awal: .5, penuh: 1, gas: .8 };   // sifat tombol di mode drift
export class Halus {
  constructor() { this.st = 0; this.gas = 0; }
  langkah(dt, arah, gas, v) {   // arah: +1 kiri, -1 kanan; gas: +1 gas, -1 rem
    const maks = DRIFT ? SD.awal + (SD.penuh - SD.awal) * clamp((Math.abs(v) - 1.5) / 2.5, 0, 1) : 1 - .42 * clamp((Math.abs(v) - 4) / 9, 0, 1), t = arah * maks, balik = t === 0 || t * this.st < 0, lj = DRIFT ? balik ? SD.lepas : SD.isi : balik ? 12 : 8;
    this.st += clamp(t - this.st, -dt * lj, dt * lj);
    if (gas === 0 || gas * this.gas < 0) this.gas = 0; if (gas < 0) gas = -.65; else gas *= DRIFT ? SD.gas : .74; if (gas) this.gas += clamp(gas - this.gas, -dt * 3.2, dt * 3.2); if (gas > 0) this.gas = Math.max(this.gas, .3);
    return [this.st, this.gas];
  }
}
