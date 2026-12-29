// Mobil off-road dari model 3D, disederhanakan & dibersihkan dari merek oleh tools/bodi-tekstur.mjs (CC BY 4.0):
// buggy = "Remote Control Car" karya bims, monster = "[Monster Truck Game] Bootleg Bigfoot" karya Rysky. Tapak ban, lengan, peredam, dan antena dibuat di sini supaya ikut bergerak.
import { STIKER } from './sponsor.js';
import { hex } from './bentuk.js';
import { kaki, antena } from './mobil.js';
import { urai } from './touring.js';
const KARET = hex('#1b1a1a'), PI = Math.PI;
// kelas bahan -> [warna, kasar, logam, jenis]; jenis 1 cat, 2 karet, 8 aksen, 9 pelek
const BH = { 0: [[1, 1, 1], .24, .3, 1], 3: [KARET, .88, 0, 2], 4: [hex('#17181b'), .5, 0, 0], 5: [hex('#b9bdc3'), .3, .85, 0], 6: [hex('#ffe9a0'), .12, 0, 0], 9: [hex('#0b0c0e'), .12, 0, 0], 10: [[1, 1, 1], .35, .1, 9], 11: [[1, 1, 1], .4, 0, 8], 12: [hex('#1d6fd0'), .35, 0, 0], 13: [hex('#1f2125'), .55, 0, 0] };
// tapak paku ban buggy: 9 baris x 36, letaknya mengikuti model asli
function tapak(M, w) {
  const dpn = w < 2, R = dpn ? .0427 : .0545, B = dpn ? .0252 : .0315; M.set({ bone: 1 + w, kind: 2, col: hex('#232221'), rough: .92, metal: 0 });
  for (let b = 0; b < 9; b++) { const u = (b - 4) / 4, x = u * B, r = R - Math.abs(u) ** 7 * .0014 - .0006, h = .0026, a = .00165; for (let i = 0; i < 36; i++) { const t = (i + b % 2 / 2) / 36 * 2 * PI, c = Math.cos(t), s = Math.sin(t), P = (e, f, g) => { const q = g ? 1 : 1.25, X = x + e * a * q, T = f * a * q, L = r + g * h; return [X, c * L - s * T, s * L + c * T]; }; M.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)); for (const [e, f, g, j] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) M.quad(P(e, f, 0), P(g, j, 0), P(g, j, 1), P(e, f, 1)); } }
}
export const muat = nama => urai(`assets/tanah/${nama}.bin?v=3`, BH, 0, (M, lod) => {
  if (nama === 'buggy' && !lod) for (let w = 0; w < 4; w++) tapak(M, w); kaki(M, null);
  M.set({ bone: 0, kind: 0, col: hex('#1a1b1e'), rough: .5, metal: 0 }); for (const s of [1, -1]) M.box([0, nama === 'monster' ? .002 : -.012, s * .1475], [.056, .034, .056], .7, .8);   // rumah gardan
  antena(M, lod, [1, 1, 1], 21, 7);
});
// lembar stiker 1024x512, latar tembus: cat di bawahnya dihitung pola() di gl.js
export async function lembar() {
  await document.fonts.load("italic 800 40px 'Saira Condensed'").catch(() => { }); const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'), teks = (t, x, y, px, w, warna, tepi) => { g.font = `italic 800 ${px}px 'Saira Condensed','Arial Narrow',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (tepi) { g.strokeStyle = tepi; g.lineWidth = px * .16; g.strokeText(t, x, y, w); } g.fillStyle = warna; g.fillText(t, x, y, w); };
  g.fillStyle = '#0b0c0f'; g.beginPath(); g.roundRect(6, 6, 244, 180, 26); g.fill(); g.fillStyle = '#fbfbf8'; g.beginPath(); g.roundRect(15, 15, 226, 162, 19); g.fill(); teks('07', 126, 102, 176, 200, '#0b0c0f');
  teks('PRECISION', 640, 56, 118, 730, '#ffffff', '#0b0c0f'); teks('PRECISION RACING', 640, 156, 84, 730, '#ffffff', '#0b0c0f'); teks('NUVORA', 200, 260, 96, 380, '#ffffff', '#0b0c0f'); teks(STIKER[1], 620, 260, 84, 400, '#ffffff', '#0b0c0f'); teks(STIKER[2], 200, 370, 84, 380, '#ffffff', '#0b0c0f'); teks(STIKER[3], 620, 370, 84, 400, '#ffffff', '#0b0c0f'); return cv;
}
