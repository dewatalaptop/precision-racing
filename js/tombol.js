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
// Membagi jari ke tombol. Kiri/Kanan satu kelompok, Gas/Rem satu kelompok, dan TIAP KELOMPOK HANYA BOLEH PUNYA SATU TOMBOL MENYALA.
// jari: Map id -> [x, y]; kotak: { l, r, b, g } persegi layar; ingat: Map id -> { g, k, n } (kelompok, tombol, urutan datang), disimpan pemanggil
export const GR = { l: 's', r: 's', b: 'p', g: 'p' };
let urut = 0;
export function bagiJari(jari, kotak, ingat) {
  const hasil = { l: 0, r: 0, b: 0, g: 0 }, jarak = (q, x, y) => Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom) * .7);
  const dekat = (x, y, gr, batas, kini) => { let bd = batas, bk = ''; for (const k in kotak) { if (gr && GR[k] !== gr) continue; const q = kotak[k], d = jarak(q, x, y) + Math.hypot(q.left + q.width / 2 - x, q.top + q.height / 2 - y) * .01 - (k === kini ? 6 : 0); if (d < bd) { bd = d; bk = k; } } return bk; };
  for (const id of ingat.keys()) if (!jari.has(id)) ingat.delete(id);
  const isi = (g, id) => [...ingat].some(([i, e]) => i !== id && e.g === g), baru = [];
  for (const [id, [x, y]] of jari) { const e = ingat.get(id); if (!e) { baru.push(id); continue; } const k = dekat(x, y, e.g, 260, e.k); e.k = k; }
  for (const id of baru) {   // jari baru: tombol terdekat; bila kelompok itu sudah dipegang jari lain dan jari ini tidak tepat di tombolnya, coba kelompok satunya
    const [x, y] = jari.get(id); let k = dekat(x, y, '', 130); if (!k) continue; if (isi(GR[k], id) && jarak(kotak[k], x, y) > 0) { const l = GR[k] === 's' ? 'p' : 's', m = isi(l, id) ? '' : dekat(x, y, l, 130); if (m) k = m; } ingat.set(id, { g: GR[k], k, n: ++urut }); }
  const menang = g => { let w = null, wn = -1; for (const [id, e] of ingat) { if (e.g !== g || !e.k) continue; const [x, y] = jari.get(id), n = e.n + (jarak(kotak[e.k], x, y) < 10 ? 1e9 : 0); if (n > wn) { wn = n; w = id; } } return w; };   // tepat di tombol mengalahkan yang di luar (telapak, genggaman), lalu yang terbaru
  for (const [id, e] of ingat) if (menang(e.g) !== id) { const [x, y] = jari.get(id); for (const k in kotak) if (GR[k] !== e.g && jarak(kotak[k], x, y) === 0) { e.g = GR[k]; e.k = k; break; } }   // jari yang kalah lalu bergeser tepat ke tombol kelompok lain: pindah
  for (const g of ['s', 'p']) { const w = menang(g); if (w !== null) hasil[ingat.get(w).k] = 1; } return hasil;
}
