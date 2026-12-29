// Papan sponsor: semua merek fiktif (dicari di web 29 Des 2026, tidak ada perusahaan bernama sama). Logo digambar kode, tanpa unduhan.
// Nuvora Systems (nuvora-systems.com) adalah perusahaan pemilik game, bukan fiktif; gambarnya assets/merek/nuvora.webp dari tools/papan-nuvora.cjs.
// Atlas 1024x1664: 14 papan 512x128 (2 kolom x 7 baris), baris ke-8 gerbang & panggung, lalu layar besar Nuvora 1024x512 dan dua spanduk Nuvora.
import { T } from './trek.js';
const BARIS = 13, URUT = [24, 1, 2, 5, 25, 3, 4, 7, 24, 8, 6, 12, 25, 9, 10, 0, 24, 11, 13];   // nomor petak; 24 & 25 = spanduk Nuvora, muncul paling sering
export const JUMLAH = URUT.length;
export const uvPapan = i => { const n = URUT[i % JUMLAH], u = n % 2 / 2, v = Math.floor(n / 2) / BARIS; return [u + .003, v + 1 / BARIS - .002, u + .497, v + .002]; }, uvGerbang = [0, 8 / BARIS - .0015, 1, 7 / BARIS + .0015], uvLayar = [.002, 12 / BARIS - .0015, .998, 8 / BARIS + .0015];
const TAU = Math.PI * 2, poli = (g, ...t) => { g.beginPath(); t.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }, segi = (g, n, r, a = 0) => { g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(Math.cos(a + i * TAU / n) * r, Math.sin(a + i * TAU / n) * r); g.closePath(); }, bulat = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
// lambang dalam ruang -40..40; a warna utama, b warna kedua, d warna dasar papan
const LAMBANG = {
  petir(g, a, b) { g.fillStyle = b; segi(g, 6, 41, Math.PI / 6); g.fill(); g.fillStyle = a; poli(g, [9, -33], [-19, 6], [-2, 6], [-9, 33], [19, -7], [2, -7]); },
  cip(g, a, b, d) { g.fillStyle = a; for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) { g.fillRect(i * 17 - 4, s * 33 - 7, 8, 14); g.fillRect(s * 33 - 7, i * 17 - 4, 14, 8); } g.fillRect(-29, -29, 58, 58); g.fillStyle = d; g.fillRect(-21, -21, 42, 42); g.fillStyle = b; poli(g, [-13, -14], [-4, -14], [-4, -4], [5, -14], [15, -14], [3, 0], [15, 14], [5, 14], [-4, 4], [-4, 14], [-13, 14]); },
  baja(g, a, b) { g.fillStyle = a; poli(g, [-38, 32], [-12, -32], [6, -32], [-20, 32]); g.fillStyle = b; poli(g, [-10, 32], [6, -8], [24, -8], [8, 32]); g.fillStyle = a; poli(g, [12, -32], [40, -32], [34, -17], [6, -17]); },
  rotor(g, a, b, d) { g.fillStyle = a; bulat(g, 0, 0, 40); g.fillStyle = d; bulat(g, 0, 0, 31); g.fillStyle = a; for (let i = 0; i < 9; i++) { g.save(); g.rotate(i * TAU / 9); poli(g, [10, -4], [22, -4], [22, -8], [28, -8], [28, 8], [22, 8], [22, 4], [10, 4]); g.restore(); } bulat(g, 0, 0, 15); g.fillStyle = d; bulat(g, 0, 0, 7); },
  ban(g, a, b, d) { g.fillStyle = a; bulat(g, 0, 0, 40); g.fillStyle = d; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); poli(g, [41, -3], [41, 5], [29, 1], [29, -4]); g.restore(); } bulat(g, 0, 0, 24); g.fillStyle = b; for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * TAU / 5); poli(g, [-3, 0], [-5, -22], [5, -22], [3, 0]); g.restore(); } bulat(g, 0, 0, 7); },
  karbon(g, a, b) { for (const [x, y, c] of [[0, -23, a], [-20, 11, a], [20, 11, b]]) { g.save(); g.translate(x, y); g.fillStyle = c; segi(g, 6, 20, Math.PI / 6); g.fill(); g.restore(); } },
  sinyal(g, a, b) { g.lineCap = 'round'; g.lineWidth = 8; [13, 26, 39].forEach((r, i) => { g.strokeStyle = i === 1 ? b : a; g.beginPath(); g.arc(-22, 24, r * 1.35, -Math.PI / 2, 0); g.stroke(); }); g.fillStyle = a; bulat(g, -22, 24, 9); },
  lensa(g, a, b, d) { g.fillStyle = a; g.beginPath(); g.moveTo(-42, 0); g.quadraticCurveTo(0, -46, 42, 0); g.quadraticCurveTo(0, 46, -42, 0); g.fill(); g.fillStyle = d; bulat(g, 0, 0, 18); g.fillStyle = b; bulat(g, 0, 0, 12); g.fillStyle = a; bulat(g, 5, -5, 4); },
  lapis(g, a, b) { [[22, a], [4, b], [-14, a]].forEach(([y, c]) => { g.fillStyle = c; poli(g, [0, y - 20], [38, y], [0, y + 20], [-38, y]); }); },
  surya(g, a, b) { g.fillStyle = a; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); poli(g, [22, -7], [41, 0], [22, 7]); g.restore(); } g.fillStyle = b; bulat(g, 0, 0, 18); },
  bendera(g, a, b) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.save(); g.transform(1, 0, -.25, 1, 0, 0); g.fillRect(-36 + i * 18, -32 + j * 16, 18, 16); g.restore(); } },
  bumi(g, a, b) { g.strokeStyle = a; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.moveTo(-36, 0); g.lineTo(36, 0); g.stroke(); g.beginPath(); g.ellipse(0, 0, 15, 36, 0, 0, TAU); g.stroke(); g.fillStyle = b; bulat(g, 25, -25, 11); },
  piala(g, a, b) { g.fillStyle = a; poli(g, [-24, -34], [24, -34], [17, 6], [5, 14], [5, 24], [-5, 24], [-5, 14], [-17, 6]); g.fillRect(-19, 24, 38, 10); g.strokeStyle = b; g.lineWidth = 7; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 25, -17, 11, s > 0 ? -1.6 : Math.PI - 1.5, s > 0 ? 1.7 : Math.PI + 1.6); g.stroke(); } }
};
// nama, bidang usaha, lambang, [dasar, dasar kedua, tulisan, aksen], miring, jarak huruf
const MEREK = [
  ['PRECISION', 'RC RACING SIMULATOR', 'bendera', ['#0b0c0f', '#1d2026', '#f4f6f8', '#ff2a35'], 1, 1],
  ['VOLTARYX', 'LITHIUM POWER SYSTEMS', 'petir', ['#0a1a33', '#12305e', '#ffffff', '#27d3ff'], 0, 5],
  ['KIRONYX', 'SEMICONDUCTORS', 'cip', ['#f4f6f8', '#dfe5ec', '#12161d', '#0a62ff'], 0, 7],
  ['FERROVANTA', 'HEAVY INDUSTRIES', 'baja', ['#c8102e', '#9a0a20', '#ffffff', '#ffd3d8'], 0, 2],
  ['TORQUENZA', 'BRUSHLESS MOTORS', 'rotor', ['#ffc20e', '#f2a900', '#15161a', '#c8102e'], 1, 1],
  ['RACE ONLINE', '2-5 PLAYERS, LIVE MULTIPLAYER', 'bumi', ['#0c7a43', '#0a5f35', '#ffffff', '#ffe04a'], 1, 1],
  ['GRIPMONDO', 'PERFORMANCE TYRES', 'ban', ['#121316', '#24262c', '#ffffff', '#ff7a00'], 1, 1],
  ['STRATIQON', 'CLOUD COMPUTING', 'lapis', ['#eef3ff', '#d5e0fb', '#1b2559', '#5b6cff'], 0, 4],
  ['CARBONEXA', 'ADVANCED COMPOSITES', 'karbon', ['#1d2126', '#30363e', '#e9edf1', '#9be11d'], 0, 3],
  ['TELVORIQ', 'GLOBAL NETWORKS', 'sinyal', ['#5a1fb8', '#43128f', '#ffffff', '#ff8ad6'], 0, 5],
  ['HELIOVANTA', 'RENEWABLE ENERGY', 'surya', ['#ffffff', '#fff0d0', '#1c3d2e', '#ff9d00'], 0, 2],
  ['OPTRAVON', 'VISION SENSORS', 'lensa', ['#003d4d', '#00566b', '#ffffff', '#35e0c0'], 0, 4],
  ['PRECISION CUP', '1:10 SCALE RC CHAMPIONSHIP', 'piala', ['#e00914', '#a9060f', '#ffffff', '#ffd45a'], 1, 0],
  ['VOLTARYX', '2S LIPO  7600 mAh  RACE PACK', 'petir', ['#27d3ff', '#0fb2e6', '#071a33', '#ffffff'], 1, 3]
];
export const STIKER = ['NUVORA', 'VOLTARYX', 'GRIPMONDO', 'KIRONYX'];
const F = "'Saira Condensed','Arial Narrow',sans-serif";
// tulisan dengan jarak huruf (Safari lama belum punya letterSpacing), dimampatkan bila melewati lebar
function tulis(g, s, x, y, px, lebar, jarak, tebal, miring) { g.font = `${miring ? 'italic ' : ''}${tebal} ${px}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const w = [...s].map(c => g.measureText(c).width + jarak), total = w.reduce((a, b) => a + b, -jarak), k = Math.min(1.22, lebar / total); g.save(); g.translate(x, y); g.scale(k, 1); let q = 0; [...s].forEach((c, i) => { g.fillText(c, q, 0); q += w[i]; }); g.restore(); return total * k; }
export function atlasSpanduk(nuvora) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1664; const g = c.getContext('2d');
  MEREK.forEach(([nama, usaha, l, [d, d2, w, a], miring, jarak], i) => { const x = i % 2 * 512, y = Math.floor(i / 2) * 128; g.save(); g.beginPath(); g.rect(x, y, 512, 128); g.clip(); g.translate(x, y); g.fillStyle = d; g.fillRect(0, 0, 512, 128); g.fillStyle = d2; poli(g, [430, 0], [512, 0], [512, 128], [372, 128]); g.fillStyle = a; g.fillRect(0, 121, 512, 7); g.save(); g.translate(66, 61); g.scale(1.1, 1.1); LAMBANG[l](g, l === 'bendera' ? '#f4f6f8' : l === 'petir' || l === 'rotor' || l === 'karbon' || l === 'lapis' || l === 'surya' || l === 'lensa' || l === 'cip' ? a === '#ffffff' ? w : a : w, l === 'bendera' ? '#0b0c0f' : l === 'petir' ? d2 : l === 'karbon' || l === 'lapis' || l === 'cip' || l === 'lensa' ? w : a, d); g.restore(); g.fillStyle = w; tulis(g, nama, 126, 75, 74, 368, jarak, 800, miring); g.fillStyle = a; tulis(g, usaha, 128, 108, 27, 362, 2.4, 800, 0); g.restore(); });
  g.fillStyle = '#121317'; g.fillRect(0, 896, 1024, 128); for (const x0 of [0, 880]) for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#f4f4f0' : '#121317'; g.fillRect(x0 + i * 16, 896 + j * 16, 16, 16); } g.fillStyle = '#f4f6f8'; tulis(g, 'PRECISION RACING', 178, 975, 88, 668, 5, 800, 1); g.fillStyle = '#ffd45a'; tulis(g, T.pembatas ? 'RC TOURING 1:10  ONLINE MULTIPLAYER' : 'RC OFF-ROAD 1:10  ONLINE MULTIPLAYER', 180, 1010, 30, 664, 4, 800, 0); if (nuvora) g.drawImage(nuvora, 0, 1024, 1024, 640); return c;
}
