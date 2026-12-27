// TREK=touring node tools/uji-rumput.mjs : cengkeraman aspal vs rumput, dan bukti bahwa memotong lewat rumput selalu lebih lambat
import * as D from '../js/dunia.js'; import { Mobil, SPEK } from '../js/fisika.js'; import { Pilot } from '../js/lawan.js';
const J = D.jalur, G = D.garis, HW = D.HW; let gagal = 0; const cek = (n, b, x = '') => { if (!b) gagal++; console.log(b ? 'LULUS' : 'GAGAL', n, x); };
// ruas lurus terpanjang
let i0 = 0, pj = 0; for (let i = 0, a = 0; i < J.n * 2; i++) { if (Math.abs(J.k[i % J.n]) < .012) { if (++a > pj) { pj = a; i0 = i - a + 1; } } else a = 0; } i0 %= J.n;
const di = (g, s = 0) => { const i = (i0 + Math.round(s / J.ds)) % J.n; return [J.x[i] + Math.cos(J.yaw[i]) * g, J.z[i] - Math.sin(J.yaw[i]) * g, J.yaw[i]]; };
const baru = (g, v, s) => { const m = new Mobil(); m.setir.tsm = 0; const [x, z, y] = di(g, s); m.taruh(x, z, y); m.v = [Math.sin(y) * v, 0, Math.cos(y) * v]; m.vf = v; for (const r of m.roda) r.om = v / SPEK.r; return m; };
const H = {}; for (const [n, g] of [['aspal', 0], ['rumput', HW + .95]]) {
  let m = baru(g, 0, 1); for (let k = 0; k < 480; k++) { m.gas = 1; m.langkah(); } const akl = m.vf;
  m = baru(g, 14, 1); for (let k = 0; k < 480; k++) { m.gas = 1; m.langkah(); } const tahan = m.vf;
  m = baru(g, 10, 1); let s = 0; for (let k = 0; k < 4800 && m.vf > .3; k++) { m.gas = -1; m.langkah(); s += m.vf / 480; }
  const b = baru(g, 7, 1); b.benda = () => { }; let lat = 0, c = 0; for (let k = 0; k < 110; k++) { b.gas = .3; b.belok = g ? -.6 : -.6; b.langkah(); if (k > 60) { lat += Math.abs(b.w[1]) * Math.hypot(b.v[0], b.v[2]) / 9.81; c++; } }
  H[n] = { akl, tahan, s, lat: lat / c }; console.log(n.padEnd(7), `setelah 1 s gas penuh ${(akl * 3.6).toFixed(0)} km/j | masuk 50 km/j digas 1 s jadi ${(tahan * 3.6).toFixed(0)} | rem dari 36 km/j ${s.toFixed(1)} m | belok ${(lat / c).toFixed(2)} g`); }
cek('rumput jauh lebih licin saat belok', H.rumput.lat < H.aspal.lat * .55); cek('rem di rumput jauh lebih panjang', H.rumput.s > H.aspal.s * 1.4); cek('rumput memperlambat mobil walau digas penuh', H.rumput.tahan < 12.5); cek('masih bisa jalan keluar dari rumput', H.rumput.akl > 2.2);
// tepi fisika = tepi yang terlihat
{ const f = l => { const [x, z] = di(l, 8); return D.permukaan(x, z); }; cek('garis tepi pas dengan gambar', f(HW + .15) === 0 && f(HW + .4) === 2 && f(-HW - .4) === 2); }
// roda sebelah di rumput saat lurus: tertarik, tapi tidak melintir
{ const m = baru(HW + .25, 15, 1), y0 = m.yaw(); let mx = 0; for (let k = 0; k < 240; k++) { m.gas = .8; m.langkah(); mx = Math.max(mx, Math.abs(m.yaw() - y0)); } cek('dua roda di rumput tidak langsung melintir', mx < .9, (mx * 57.3).toFixed(0) + '°'); }
// garis balap dihitung ulang dengan batas melebar ke rumput
const asli = { x: [...G.x], z: [...G.z], k: [...G.k], v: [...G.v] };
function lebar(M, latR) { const { n, st, ds } = G, o = new Float64Array(n), X = [], Z = [], c = [], s = []; for (let i = 0; i < n; i++) { X[i] = J.x[i * st]; Z[i] = J.z[i * st]; c[i] = Math.cos(J.yaw[i * st]); s[i] = Math.sin(J.yaw[i * st]); } const px = i => X[i] + c[i] * o[i], pz = i => Z[i] - s[i] * o[i];
  for (let t = 0; t < 900; t++) for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n; o[i] = Math.max(-M, Math.min(M, o[i] + (((px(a) + px(b)) / 2 - px(i)) * c[i] - ((pz(a) + pz(b)) / 2 - pz(i)) * s[i]) * .9)); }
  for (let i = 0; i < n; i++) { G.x[i] = px(i); G.z[i] = pz(i); } for (let i = 0; i < n; i++) { const a = (i + n - 2) % n, b = (i + 2) % n; let d = Math.atan2(G.x[b] - G.x[i], G.z[b] - G.z[i]) - Math.atan2(G.x[i] - G.x[a], G.z[i] - G.z[a]); d = Math.atan2(Math.sin(d), Math.cos(d)); G.k[i] = d / (2 * ds); G.v[i] = Math.min(21, Math.sqrt((Math.abs(o[i]) > HW ? latR : 14) / Math.max(.02, Math.abs(G.k[i])))); }
  for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) G.v[i] = Math.min(G.v[i], Math.sqrt(G.v[(i + 1) % n] ** 2 + 18 * ds)); }
function putar(mahir) { const m = new Mobil(); m.setir.tsm = 0; const a = Math.round(D.S_MULAI / J.ds); m.taruh(J.x[a], J.z[a], J.yaw[a]); let re = 0; const t0 = m.taruh.bind(m); m.taruh = (...q) => { re++; t0(...q); }; const p = new Pilot(m, mahir); let t = 0, tl = 0, tot = 0, i = p.i, lap = [], r = 0, c = 0; while (t < 150 && lap.length < 3) { p.kemudi(1 / 60); for (let k = 0; k < 8; k++) m.langkah(); t += 1 / 60; c++; if (m.roda.some(q => q.surf)) r++; let d = p.i - i; if (d < -G.n / 2) d += G.n; if (d > G.n / 2) d -= G.n; tot += d; i = p.i; if (tot >= G.n * (lap.length + 1)) { lap.push(t - tl); tl = t; } } return { b: lap.length === 3 ? Math.min(...lap.slice(1)) : 999, r: r / c * 100, re }; }
const terbaik = (n) => { let b = { b: 999 }; for (const h of [.8, .9, 1, 1.05, 1.1, 1.15]) { const q = putar(h); if (q.b < b.b) b = { ...q, h }; } console.log(n.padEnd(26), `putaran terbaik ${b.b.toFixed(2)} s, ${b.r?.toFixed(0)}% waktu menyentuh rumput, reset ${b.re}`); return b.b; };
let bersih = 999; for (const M of [HW - .3, HW]) { lebar(M, 14); bersih = Math.min(bersih, terbaik(`di aspal ${(M - HW).toFixed(1)} m`)); } let curang = 999; for (const M of [HW + .3, HW + .5, HW + .7, HW + 1.3]) for (const l of [14, 10, 6]) { lebar(M, l); curang = Math.min(curang, terbaik(`potong +${(M - HW).toFixed(1)} m, laju ${l}`)); }
cek('memotong lewat rumput lebih lambat', curang > bersih + .2, `${(curang - bersih).toFixed(2)} s`); Object.assign(G, asli); process.exit(gagal ? 1 : 0);
