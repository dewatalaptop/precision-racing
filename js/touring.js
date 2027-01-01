// Mobil touring. Bodi utama: assets/touring/bodi.bin, dibuat tools/bodi-aventador.mjs dari model "Lamborghini Aventador LP700-4 (untextured)"
// karya Todarac (sketchfab.com/todarac), lisensi CC-BY 4.0, diubah: logo dibuang, kit bodi lebar & sayap ditambahkan. Roda dan stiker dibuat di sini.
import { STIKER } from './sponsor.js';
import { Mesh, hex } from './bentuk.js';
import { SPEK as S } from './fisika.js';
import { PEMULA } from './trek.js';
const KARET = hex('#1a1a1b'), PI = Math.PI, SK = S.tz / 1.35, YT = -.035; let A = null;   // SK: meter asli -> skala RC; YT: tinggi aspal terhadap pusat mobil
export async function siap() { if (PEMULA) return; /* bodi Aventador hanya untuk kelas Pro */ 
  document.fonts.load("italic 800 40px 'Saira Condensed'").catch(() => { }); const u = 'assets/touring/bodi.bin?v=2', pra = await window.__pra?.[u]?.catch(() => null), b = pra ? await pra.arrayBuffer() : await fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }), [n, i0, i1] = new Uint32Array(b, 0, 3); let o = 12;
  A = { n, p: new Int16Array(b, o, n * 3), u: new Uint16Array(b, o += n * 6, n * 2), i: [new Uint16Array(b, o += n * 4, i0), new Uint16Array(b, o + i0 * 2, i1)] }; o += (i0 + i1) * 2; A.nm = new Int8Array(b, o, n * 3); A.b = new Uint8Array(b, o += n * 3, n); A.ao = new Uint8Array(b, o + n, n);
}
export function model(k, lod) {
  const M = new Mesh(), peta = new Int32Array(A.n).fill(-1); M.lod = lod;
  // cat, plastik hitam, kaca, lampu, lampu belakang, karbon, logam, stiker, baut, rongga, lensa: [warna, kasar, logam, jenis]
  const BH = [[[1, 1, 1], .30, .28, 1], [hex('#141517'), .5, 0, 0], [hex('#0c0f12'), .06, 0, 0], [hex('#f4f8ff'), .1, 0, 3], [hex('#e0101a'), .12, 0, 4], [hex('#111214'), .42, 0, 0], [hex('#9a9da3'), .25, .9, 0], [[1, 1, 1], .30, .28, 1], [hex('#1c1d20'), .4, 0, 0], [hex('#060607'), .9, 0, 0], [hex('#59626b'), .08, 0, 0]];
  for (const i of A.i[lod]) { if (peta[i] < 0) { const [c, r, m, j] = BH[A.b[i]], g = Math.sqrt(A.ao[i] / 255), q = i * 3; M.rough = r; M.metal = m; M.kind = j; peta[i] = M.v([A.p[q] / 12000 * SK, A.p[q + 1] / 12000 * SK + YT, A.p[q + 2] / 12000 * SK], [A.nm[q], A.nm[q + 1], A.nm[q + 2]], A.u[i * 2] / 65535, A.u[i * 2 + 1] / 65535, [c[0] * g, c[1] * g, c[2] * g]); } M.i.push(peta[i]); }
  for (let w = 0; w < 4; w++) roda(M, 1 + w, w % 2 ? -1 : 1, k.roda, w > 1); for (let w = 0; w < 4; w++) { const s = w % 2 ? -1 : 1; M.set({ bone: 5 + w, kind: 0, col: hex(k.roda.rem), rough: .3, metal: 0 }); M.box([s * .0015, .0085, -.0118], [.007, .0135, .008]); M.set({ col: hex('#3a3c40'), rough: .5 }); M.cyl([-s * .03, 0, 0], [-s * .004, 0, 0], .004, .004, 6); }
  return M.data();
}
function roda(M, bone, s, g, blk) {
  const R = S.r, W = .013, rr = .0247; M.set({ bone, kind: 2, col: KARET, rough: .8, metal: 0 }); M.lathe([[s * W * .9, rr - .0004], [s * W, .0262], [s * W * .99, .0288], [s * W * .8, R - .0002], [s * W * .4, R], [-s * W * .4, R], [-s * W * .8, R - .0002], [-s * W, .0285], [-s * W * .9, rr]], M.lod ? 14 : 34);
  M.set({ kind: 0, col: hex(g.bibir), rough: .75, metal: 0 }); M.lathe([[s * (W * .995 + .0003), .0284], [s * (W * .95 + .0005), .0296]], M.lod ? 14 : 34);
  const f = W * .93; M.set({ kind: 0, col: hex(g.bibir), rough: .18, metal: .85 }); M.lathe([[s * f, rr], [s * (f + .0004), rr - .0009], [s * (f - .0012), rr - .0017], [s * (f - g.dalam), rr - .0026]], 30); M.set({ col: hex('#0c0c0d'), rough: .9, metal: 0 }); M.lathe([[s * (f - g.dalam), rr - .0026], [s * (-W * .5), rr - .004], [s * (-W * .55), 0]], 18); M.set({ col: hex('#8c8f94'), rough: .35, metal: .8 }); M.lathe([[s * -.0008, .0165], [s * .0008, .0163], [s * .0008, .006]], 22);
  const n = g.jari, kem = g.ganda || 0; M.set({ col: hex(g.velg), rough: g.kasar ?? .3, metal: g.logam ?? .5 }); for (let i = 0; i < n; i++) for (const e of kem ? [-1, 1] : [0]) { const a = i / n * 2 * PI, co = Math.cos(a), si = Math.sin(a); M.X = p => [p[0], p[1] * co - p[2] * si, p[1] * si + p[2] * co]; const x0 = s * (f - g.dalam * .75 - .0006), x1 = s * (f - .0016), o = kem * e, D = [[x0, .0035, o * .35 - g.l0], [x1, rr - .0018, o - g.l1], [x1, rr - .0018, o + g.l1], [x0, .0035, o * .35 + g.l0]], b = D.map(p => [p[0] - s * .0035, p[1], p[2] * 1.12]); M.quad(...D); if (!M.lod) { M.quad(D[0], D[1], b[1], b[0]); M.quad(D[3], D[2], b[2], b[3]); } M.X = null; }
  M.cyl([s * (f - g.dalam - .002), 0, 0], [s * (f - g.dalam * .72), 0, 0], .0058, .0050, 14); M.set({ col: hex(g.mur), rough: .3, metal: .7 }); M.cyl([s * (f - g.dalam * .72), 0, 0], [s * (f - g.dalam * .72 + .0016), 0, 0], .0022, .0018, 6); if (!M.lod) for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3; M.cyl([s * (f - g.dalam * .74), Math.cos(a) * .0039, Math.sin(a) * .0039], [s * (f - g.dalam * .74 + .001), Math.cos(a) * .0039, Math.sin(a) * .0039], .0006, .0006, 5); } M.set({ metal: 0 });
}
// lembar stiker 1024x512, latar tembus pandang: pola cat di bawahnya dihitung di shader
export function kulit(k) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'), F = "'Saira Condensed','Arial Narrow',sans-serif", teks = (t, x, y, px, w, warna, rata = 'center') => { g.fillStyle = warna; g.font = `italic 800 ${px}px ${F}`; g.textAlign = rata; g.textBaseline = 'middle'; g.fillText(t, x, y, w); }, jajar = (x, y, w, h, m, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + m, y); g.lineTo(x + w, y); g.lineTo(x + w - m, y + h); g.lineTo(x, y + h); g.fill(); };
  teks('PRECISION RACING', 512, 52, 92, 860, k.id === 'lb' && k.pola[0] === 0 ? '#ffffff' : k.c); g.fillStyle = '#0a0a0c'; g.fillRect(2, 100, 580, 60); teks('PRECISION RACING', 282, 131, 48, 500, '#f2f4f6'); g.fillStyle = '#f4f3ea'; g.fillRect(596, 100, 272, 92); teks(`PRC ${k.no}`, 732, 148, 74, 230, '#15171a');
  // papan nomor: bidang putih miring, garis aksen, angka hitam
  jajar(8, 204, 288, 192, 34, '#0b0c0f'); jajar(16, 210, 272, 180, 32, '#fbfbf8'); jajar(16, 362, 272 - 5, 28, 5, k.b === '#0d0f12' || k.b === '#0a0d18' ? k.a : k.b); teks(k.no, 150, 290, 178, 220, '#0b0c0f'); teks('RC TOURING', 146, 377, 25, 200, '#ffffff');
  g.fillStyle = '#0c0d10'; g.fillRect(304, 196, 720, 98); jajar(312, 200, 700, 8, 3, k.pola[0] ? k.c : k.a); teks('PRECISION RACING', 665, 251, 88, 680, '#f4f6f8');   // sayap
  // tumpukan sponsor & bendera
  g.fillStyle = '#d8101c'; g.fillRect(420, 306, 66, 22); g.fillStyle = '#ffffff'; g.fillRect(420, 328, 66, 22); STIKER.map((t, i) => [t, [374, 414, 454, 492][i]]).forEach(([t, y]) => teks(t, 460, y, 41, 280, k.t));
  if (!k.pola[0]) jajar(622, 406, 396, 98, 40, k.b); teks('PRECISION', 820, 457, 92, 300, k.pola[0] ? k.t : '#ffffff'); g.fillStyle = k.a; g.fillRect(6, 410, 292, 96); teks(k.no, 150, 460, 96, 200, k.t); return cv;
}
// mobil bertekstur: kelas bahan -> [warna, kasar, logam, jenis]; jenis 6 cakram rem yang membara, 1 cat berkilap (bagian tembus pada lembar warna = cat, dihitung pola() di gl.js), 5 bertekstur tanpa kilap, 2 karet, 4 lampu rem
const BT = [[[1, 1, 1], .28, .28, 1], [[1, 1, 1], .8, 0, 5], [[1, 1, 1], .32, .25, 5], [KARET, .8, 0, 2], [hex('#0d0e10'), .6, 0, 0], [hex('#7d8086'), .35, .8, 0], [hex('#f4f8ff'), .1, 0, 3], [hex('#e0101a'), .12, 0, 4], [hex('#6d7076'), .4, .7, 6], [hex('#17181b'), .24, 0, 0]];
export async function lembar(n) { const i = new Image(); i.src = `assets/touring/${n}.webp?v=3`; await i.decode(); return i; }
export async function muat(nama) {
  return urai(`assets/touring/${nama}.bin?v=${PEMULA ? 3 : 2}`, BT, YT);
}
// tambah(M, lod): bagian buatan kode yang ikut dalam satu jaring (roda bertapak, kaki-kaki, antena)
export async function urai(u, BT, YT, tambah) {
  const b = await fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }), [n, i0, i1] = new Uint32Array(b, 0, 3); let o = 12;
  const p = new Int16Array(b, o, n * 3), t = new Uint16Array(b, o += n * 6, n * 2), I = [new Uint16Array(b, o += n * 4, i0), new Uint16Array(b, o + i0 * 2, i1)]; o += (i0 + i1) * 2; const nm = new Int8Array(b, o, n * 3), bh = new Uint8Array(b, o += n * 3, n), ao = new Uint8Array(b, o + n, n), tl = new Uint8Array(b, o + n * 2, n);
  const buat = (ix, lod) => { const M = new Mesh(), peta = new Int32Array(n).fill(-1); for (const i of ix) { if (peta[i] < 0) { const [c, r, m, j] = BT[bh[i]], g = Math.sqrt(ao[i] / 255), q = i * 3; M.rough = r; M.metal = m; M.kind = j; M.bone = tl[i]; peta[i] = M.v([p[q] / 1e5, p[q + 1] / 1e5 + (tl[i] ? 0 : YT), p[q + 2] / 1e5], [nm[q], nm[q + 1], nm[q + 2]], t[i * 2] / 65535, t[i * 2 + 1] / 65535, [c[0] * g, c[1] * g, c[2] * g]); } M.i.push(peta[i]); } M.lod = lod; tambah?.(M, lod); return M.data(); };
  return [buat(I[0], 0), buat(I[1], 1)];
}
