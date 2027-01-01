// Mengubah tombol nyala/mati menjadi gerakan jempol yang halus: servo mengalir, sudut mengecil saat kencang, gas naik bertahap.
import { ASPAL, PEMULA } from './trek.js';
import { SPEK } from './fisika.js';
const SPEK_TZ2 = 2 * SPEK.tz, KUNCI = SPEK.kunci;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// aspal: tombol ditahan penuh = sudut roda depan tepat di batas cengkeraman untuk laju itu, jadi belokan selalu terjawab dan tidak pernah berlebihan
export const SA = { lat: PEMULA ? 14 : 15, slip: .07, isi: 7, lepas: 11 };
export class Halus {
  constructor() { this.st = 0; this.gas = 0; }
  langkah(dt, arah, gas, v) {   // arah: +1 kiri, -1 kanan; gas: +1 gas, -1 rem
    const maks = ASPAL ? clamp((SPEK_TZ2 * SA.lat / Math.max(1, v * v) + SA.slip) / KUNCI, .2, 1) : 1 - .42 * clamp((Math.abs(v) - 4) / 9, 0, 1), t = arah * maks, balik = t === 0 || t * this.st < 0, lj = ASPAL ? balik ? SA.lepas : SA.isi : balik ? 12 : 8;
    this.st += clamp(t - this.st, -dt * lj, dt * lj);
    if (gas === 0 || gas * this.gas < 0) this.gas = 0; if (gas < 0) gas = -.65; else gas *= ASPAL ? 1 : .74; if (gas) this.gas += clamp(gas - this.gas, -dt * 3.2, dt * 3.2); if (gas > 0) this.gas = Math.max(this.gas, .3);
    return [this.st, this.gas];
  }
}
