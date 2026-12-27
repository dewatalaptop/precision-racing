// Mobil touring. Bodi: assets/touring/bodi.bin, dibuat tools/bodi-aventador.mjs dari model "Lamborghini Aventador LP700-4 (untextured)"
// karya Todarac (sketchfab.com/todarac), lisensi CC-BY 4.0, diubah: logo dibuang, kit bodi lebar & sayap ditambahkan. Roda dan stiker dibuat di sini.
import { Mesh, hex } from './bentuk.js';
import { SPEK as S } from './fisika.js';
const KARET = hex('#1a1a1b'), PI = Math.PI, SK = S.tz / 1.35, YT = -.035; let A = null;   // SK: meter asli -> skala RC; YT: tinggi aspal terhadap pusat mobil
export async function siap() {
  document.fonts.load("italic 800 40px 'Saira Condensed'").catch(() => { }); const u = 'assets/touring/bodi.bin', pra = await window.__pra?.[u]?.catch(() => null), b = pra ? await pra.arrayBuffer() : await fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }), [n, i0, i1] = new Uint32Array(b, 0, 3); let o = 12;
  A = { n, p: new Int16Array(b, o, n * 3), u: new Uint16Array(b, o += n * 6, n * 2), i: [new Uint16Array(b, o += n * 4, i0), new Uint16Array(b, o + i0 * 2, i1)] }; o += (i0 + i1) * 2; A.nm = new Int8Array(b, o, n * 3); A.b = new Uint8Array(b, o += n * 3, n); A.ao = new Uint8Array(b, o + n, n);
}
export function model(k, lod) {
  const M = new Mesh(), a = hex(k.a), peta = new Int32Array(A.n).fill(-1); M.lod = lod;
  // cat, plastik hitam, kaca, lampu, lampu belakang, karbon, logam, stiker, baut, rongga, lensa: [warna, kasar, logam, jenis]
  const BH = [[a, .17, .32, 0], [hex('#141517'), .5, 0, 0], [hex('#0c0f12'), .06, 0, 0], [hex('#f4f8ff'), .1, 0, 3], [hex('#e0101a'), .12, 0, 4], [hex('#111214'), .42, 0, 0], [hex('#9a9da3'), .25, .9, 0], [[1, 1, 1], .2, 0, 1], [hex('#1c1d20'), .4, 0, 0], [hex('#060607'), .9, 0, 0], [hex('#59626b'), .08, 0, 0]];
  for (const i of A.i[lod]) { if (peta[i] < 0) { const [c, r, m, j] = BH[A.b[i]], g = Math.sqrt(A.ao[i] / 255), q = i * 3; M.rough = r; M.metal = m; M.kind = j; peta[i] = M.v([A.p[q] / 12000 * SK, A.p[q + 1] / 12000 * SK + YT, A.p[q + 2] / 12000 * SK], [A.nm[q], A.nm[q + 1], A.nm[q + 2]], A.u[i * 2] / 65535, A.u[i * 2 + 1] / 65535, [c[0] * g, c[1] * g, c[2] * g]); } M.i.push(peta[i]); }
  for (let w = 0; w < 4; w++) roda(M, 1 + w, w % 2 ? -1 : 1, k.roda, w > 1); for (let w = 0; w < 4; w++) { const s = w % 2 ? -1 : 1; M.set({ bone: 5 + w, kind: 0, col: hex(k.roda.rem), rough: .3, metal: 0 }); M.box([s * .0015, .0085, -.0118], [.007, .0135, .008]); M.set({ col: hex('#3a3c40'), rough: .5 }); M.cyl([-s * .03, 0, 0], [-s * .004, 0, 0], .004, .004, 6); }
  return M.data();
}
function roda(M, bone, s, g, blk) {
  const R = S.r, W = .013, rr = .0247; M.set({ bone, kind: 2, col: KARET, rough: .8, metal: 0 }); M.lathe([[s * W * .9, rr - .0004], [s * W, .0262], [s * W * .99, .0288], [s * W * .8, R - .0002], [s * W * .4, R], [-s * W * .4, R], [-s * W * .8, R - .0002], [-s * W, .0285], [-s * W * .9, rr]], M.lod ? 14 : 34);
  const f = W * .93; M.set({ kind: 0, col: hex(g.bibir), rough: .18, metal: .85 }); M.lathe([[s * f, rr], [s * (f + .0004), rr - .0009], [s * (f - .0012), rr - .0017], [s * (f - g.dalam), rr - .0026]], 30); M.set({ col: hex('#0c0c0d'), rough: .9, metal: 0 }); M.lathe([[s * (f - g.dalam), rr - .0026], [s * (-W * .5), rr - .004], [s * (-W * .55), 0]], 18); M.set({ col: hex('#8c8f94'), rough: .35, metal: .8 }); M.lathe([[s * -.0008, .0165], [s * .0008, .0163], [s * .0008, .006]], 22);
  const n = g.jari, kem = g.ganda || 0; M.set({ col: hex(g.velg), rough: g.kasar ?? .3, metal: g.logam ?? .5 }); for (let i = 0; i < n; i++) for (const e of kem ? [-1, 1] : [0]) { const a = i / n * 2 * PI, co = Math.cos(a), si = Math.sin(a); M.X = p => [p[0], p[1] * co - p[2] * si, p[1] * si + p[2] * co]; const x0 = s * (f - g.dalam * .75 - .0006), x1 = s * (f - .0016), o = kem * e, D = [[x0, .0035, o * .35 - g.l0], [x1, rr - .0018, o - g.l1], [x1, rr - .0018, o + g.l1], [x0, .0035, o * .35 + g.l0]], b = D.map(p => [p[0] - s * .0035, p[1], p[2] * 1.12]); M.quad(...D); if (!M.lod) { M.quad(D[0], D[1], b[1], b[0]); M.quad(D[3], D[2], b[2], b[3]); } M.X = null; }
  M.cyl([s * (f - g.dalam - .002), 0, 0], [s * (f - g.dalam * .72), 0, 0], .0058, .0050, 14); M.set({ col: hex(g.mur), rough: .3, metal: .7 }); M.cyl([s * (f - g.dalam * .72), 0, 0], [s * (f - g.dalam * .72 + .0016), 0, 0], .0022, .0018, 6); if (!M.lod) for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3; M.cyl([s * (f - g.dalam * .74), Math.cos(a) * .0039, Math.sin(a) * .0039], [s * (f - g.dalam * .74 + .001), Math.cos(a) * .0039, Math.sin(a) * .0039], .0006, .0006, 5); } M.set({ metal: 0 });
}
// lembar stiker 1024x256: tulisan rok samping, pita kaca depan, pelat belakang
export function kulit(k) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const g = cv.getContext('2d'), teks = (t, x, y, px, w, warna) => { g.fillStyle = warna; g.font = `italic 800 ${px}px 'Saira Condensed','Arial Narrow',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, w); };
  g.fillStyle = k.a; g.fillRect(0, 0, 1024, 256); teks('LATERIT + PERFORMANCE', 512, 52, 96, 860, '#0c0d0f'); g.fillStyle = '#0a0a0c'; g.fillRect(0, 100, 580, 156); teks('LATERIT PERFORMANCE', 282, 131, 44, 500, '#e9ebee'); g.fillStyle = '#f4f3ea'; g.fillRect(590, 100, 434, 156); teks('LTR 10', 732, 148, 74, 230, '#15171a'); return cv;
}
