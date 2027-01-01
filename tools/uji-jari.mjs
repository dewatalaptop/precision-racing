// Uji pembagian jari ke tombol: dua arah (atau gas + rem) tidak pernah menyala bersamaan
import { bagiJari } from '../js/tombol.js';
const q = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }), K = { l: q(15, 513, 77, 112), r: q(99, 513, 77, 112), b: q(215, 513, 77, 112), g: q(299, 453, 77, 172) };
let no = 0; const cek = (n, ok, x = '') => { if (!ok) no++; console.log(ok ? 'LULUS' : 'GAGAL', n, x); }, s = o => Object.keys(o).filter(k => o[k]).join('');
const main = () => { const J = new Map(), I = new Map(); return { set: (id, x, y) => (J.set(id, [x, y]), s(bagiJari(J, K, I))), lepas: id => (J.delete(id), s(bagiJari(J, K, I))) }; };
{ const m = main(); cek('kiri + gas', m.set(1, 50, 570) === 'l' && m.set(2, 340, 560) === 'lg'); cek('geser kiri ke kanan tanpa diangkat', m.set(1, 140, 570) === 'rg'); cek('lepas gas', m.lepas(2) === 'r'); cek('lepas semua', m.lepas(1) === ''); }
{ const m = main(); m.set(1, 50, 570); cek('jempol kanan di celah Kanan-Rem menjadi rem, bukan kanan', m.set(2, 190, 570) === 'lb', m.set(2, 190, 570)); cek('lalu geser ke gas', m.set(2, 340, 560) === 'lg'); }
{ const m = main(); m.set(1, 2, 430); cek('telapak di tepi kalah dari jempol di tombol', m.set(2, 140, 570) === 'r'); const n = main(); n.set(1, 140, 570); cek('telapak datang belakangan tetap kalah', n.set(2, 2, 430) === 'r'); cek('telapak diangkat', n.lepas(2) === 'r'); }
{ const m = main(); m.set(1, 50, 570); cek('dua jari di kiri & kanan: yang terbaru menang', m.set(2, 140, 570) === 'r'); cek('jari terbaru dilepas: kembali ke kiri', m.lepas(2) === 'l'); }
{ const m = main(); m.set(1, 50, 570); m.set(2, 140, 570); cek('jari kalah bergeser ke gas', m.set(1, 340, 560) === 'rg'); }
{ const m = main(); let g = 0, l = m.set(1, 92, 570); for (let i = 0; i < 200; i++) { const k = m.set(1, 95.5 + (i % 2 ? 1.5 : -1.5), 570); if (k !== l) g++; l = k; } cek('jempol di batas kiri/kanan tidak berkedip', g <= 1, g); }
{ let b = 0, hilang = 0, a = 7; const R = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let n = 0; n < 4000; n++) { const m = main(), P = new Map(); for (let i = 0; i < 40; i++) { const id = 1 + Math.floor(R() * 4); let o; if (P.has(id) && R() < .3) { P.delete(id); o = m.lepas(id); } else { P.set(id, [R() * 390, 400 + R() * 264]); o = m.set(id, ...P.get(id)); } if (/l.*r/.test(o) || /b.*g/.test(o)) b++; if (!P.size && o) hilang++; } } cek('160.000 gerakan acak: tak pernah bersamaan, tak pernah tersangkut', !b && !hilang, b + ' ' + hilang); }
process.exit(no ? 1 : 0);
