// Bodi mobil touring: supercar mesin tengah dengan kit bodi lebar. Dirancang dalam meter ukuran asli (y = 0 di aspal, z = 0 di tengah jarak sumbu), lalu diperkecil ke skala RC.
// Bodi = penampang yang disusun sepanjang mobil dari beberapa kurva; kaca, lampu, dan garis panel dilukis di kanvas dengan kurva yang sama.
import { Mesh, hex } from './bentuk.js';
import { SPEK as S } from './fisika.js';
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, YT = -.035;   // tinggi aspal terhadap pusat mobil
// kurva monoton (tidak meluber di antara titik)
const kurva = P => {
  const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return z => { if (z <= P[0][0]) return P[0][1]; if (z >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (P[i + 1][0] < z) i++; const h = P[i + 1][0] - P[i][0], t = (z - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
};
// yc tinggi garis tengah, we setengah lebar atap/kap, ys & ws garis bahu, wm lebar terluar, yb & wb tepi bawah, hidung/ekor: lekuk depan & belakang menurut tinggi
const BENTUK = {
  lb: { sumbu: 2.70, Zf: 2.37, Zr: -2.38, ra: .378, mahkota: .03, ym: .50, bow: [.34, 2.1, .12, 3],
    yc: [[-2.38, .86], [-2.25, .91], [-1.9, .955], [-1.2, 1.03], [-.6, 1.105], [-.1, 1.136], [.15, 1.125], [.35, 1.07], [1.3, .735], [1.6, .65], [1.95, .55], [2.2, .465], [2.37, .39]],
    we: [[-2.38, .74], [-1.6, .66], [-.8, .52], [0, .50], [.35, .54], [1.3, .70], [1.7, .68], [2.37, .54]], ys: [[-2.38, .80], [-1.9, .89], [-1.35, .93], [-.8, .86], [0, .80], [.7, .78], [1.35, .77], [1.8, .66], [2.15, .51], [2.37, .37]], ws: [[-2.38, .86], [-1.35, .92], [-.6, .86], [0, .86], [1.35, .88], [1.9, .82], [2.37, .66]],
    wm: [[-2.38, .93], [-1.9, 1.0], [-1.35, 1.02], [-.7, .96], [.5, .96], [1.35, 1.0], [1.9, .95], [2.37, .80]], yb: [[-2.38, .22], [-1.8, .15], [-1, .10], [2.37, .10]], wb: .96, hidung: [[.1, .05], [.2, .06], [.3, 0], [.39, -.06]], ekor: [[.22, .16], [.4, .04], [.6, 0], [.86, .06]] },
};
const li = (A, t) => { const n = A.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i; return A[i] + (A[i + 1] - A[i]) * k; };   // nilai antara, supaya normal terhitung benar
const HITAM = hex('#17181a'), KARBON = hex('#0f1012'), KARET = hex('#1a1a1b');
function siapkan(id) {
  const c = BENTUK[id]; if (c.W) return c; for (const k of ['yc', 'we', 'ys', 'ws', 'wm', 'yb', 'hidung', 'ekor']) c[k] = kurva(c[k]); c.sk = 2 * S.tz / c.sumbu; c.yw = S.r / c.sk; c.zw = c.sumbu / 2; c.ye = z => c.yc(z) - c.mahkota;
  c.W = (z, y) => { const u = clamp((z + .97) / 1.95, 0, 1), rusuk = .74 - .34 * u, d = rusuk - y, f = clamp((z + .97) / .06, 0, 1) * clamp((.98 - z) / .5, 0, 1); return c.W0(z, y) - (d > 0 ? f * (.055 + .085 * (1 - u)) * clamp(d / .07, 0, 1) * clamp((y - .13) / .22, 0, 1) : 0); };   // pintu cekung di bawah garis rusuk, makin dalam ke lubang udara belakang
  c.W0 = (z, y) => { const a = c.yb(z), b = c.ys(z), m = c.wm(z); return y >= c.ym && b > c.ym ? m - (m - c.ws(z)) * Math.pow(clamp((y - c.ym) / (b - c.ym), 0, 1), 1.8) : m - (m - c.wb * m / c.wm(0)) * Math.pow(clamp((c.ym - y) / Math.max(.05, c.ym - a), 0, 1), 2.2); };
  // ujung depan & belakang melengkung menurut lebar (bow) dan tinggi (hidung/ekor)
  c.ujung = (z, x, y) => { const [b, p, b2, p2] = c.bow, f = clamp((z - c.Zf + .5) / .5, 0, 1), r = clamp((c.Zr + .4 - z) / .4, 0, 1), k = Math.abs(x) / c.wm(z); return z + f * f * (c.hidung(y) - b * Math.pow(k, p)) + r * r * (c.ekor(y) + b2 * Math.pow(k, p2)); };
  // titik permukaan: q 0..1 sisi, 1..2 jendela, 2..3 atap/kap; dari = tepi bawah (naik di lengkung roda)
  c.P = (z, q, dari = c.yb(z)) => { const ys = c.ys(z), ws = c.ws(z), we = c.we(z), ye = c.ye(z); let x, y; if (q <= 1) { const yk = .74 - .34 * clamp((z + .97) / 1.95, 0, 1); y = z > -.975 && z < .985 && yk > dari ? q < 8 / 13 ? dari + (yk - dari) * q * 13 / 8 : yk + (ys - yk) * (q - 8 / 13) * 13 / 5 : dari + (ys - dari) * q; x = c.W(z, y); } else if (q <= 2) { const t = q - 1; x = ws + (we - ws) * t + .022 * Math.sin(t * PI) * clamp((ye - ys) * 4, 0, 1); y = ys + (ye - ys) * t; } else { const t = q - 2; x = we * (1 - t); y = ye + (c.yc(z) - ye) * (1 - (1 - t) * (1 - t)); } return [x, y, c.ujung(z, x, y)]; };
  return c;
}
// ---- letak tekstur 1024x1024: sisi, atas (separuh, cermin), depan, belakang, dan tempelan
const K = 1024 / 4.9, KF = 230, UV = { sisi: (z, y) => [(z + 2.45) * K, (1.5 - y) * K], atas: (z, x) => [(z + 2.45) * K, 328 + x * K], depan: (x, y) => [256 + x * KF, 560 + (1.15 - y) * KF], belakang: (x, y) => [768 + x * KF, 560 + (1.15 - y) * KF] };
// kumpulan segitiga -> normal halus yang patah hanya di lekuk tajam
class Kulit {
  constructor(c) { this.c = c; this.p = []; this.u = []; this.i = []; }
  v(p, u) { this.p.push(p); this.u.push(u); return this.p.length - 1; }
  kisi(nu, nv, f) { const o = this.p.length; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.v(...f(i, j)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i; this.i.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); } }
  tuang(M, sudut = .90) {
    const F = [], peta = new Map(), kunci = this.p.map(p => p.map(q => Math.round(q * 2000)).join()), dw = this.p.map(() => [0, 0, 0]);
    for (let i = 0; i < this.i.length; i += 3) { const t = this.i.slice(i, i + 3), [a, b, c] = t.map(q => this.p[q]), x = b.map((q, k) => q - a[k]), y = c.map((q, k) => q - a[k]); let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = Math.hypot(...n); if (l < 1e-9) continue; const d = n[0] * (a[0] + b[0] + c[0]) + n[1] * (a[1] + b[1] + c[1] - 1.5) + n[2] * (a[2] + b[2] + c[2]) * .35; if (d < 0) n = n.map(q => -q); const f = { n, s: n.map(q => q / l) }; F.push(t); for (const q of t) { for (let k = 0; k < 3; k++) dw[q][k] += n[k]; (peta.get(kunci[q]) || peta.set(kunci[q], []).get(kunci[q])).push(f); } }
    const o = M.nv; this.p.forEach((p, i) => { const d = dw[i], l = Math.hypot(...d) || 1, n = [0, 0, 0]; for (const f of peta.get(kunci[i]) || []) if ((f.s[0] * d[0] + f.s[1] * d[1] + f.s[2] * d[2]) / l > sudut) for (let k = 0; k < 3; k++) n[k] += f.n[k]; M.v(p, Math.hypot(...n) ? n : [0, 1, 0], this.u[i][0] / 1024, this.u[i][1] / 1024); }); for (const t of F) M.i.push(...t.map(q => q + o));
  }
}
export function model(k, lod) {
  const c = siapkan(k.id), M = new Mesh(); M.lod = lod; M.X = p => [p[0] * c.sk, p[1] * c.sk + YT, p[2] * c.sk]; const { ra, yw, zw, Zf, Zr } = c, g = new Kulit(c), n = lod ? .55 : 1, N = q => Math.max(2, Math.round(q * n));
  // kolom sepanjang mobil: rapat di lengkung roda dan ujung
  const kol = [], ruas = (a, b, m, e = 0) => { for (let i = kol.length && !e ? 1 : 0; i <= m; i++) kol.push([a + (b - a) * i / m, 0]); }, busur = z0 => { const m = N(12); for (let i = 0; i <= m; i++) kol.push([z0 - Math.cos(i / m * PI) * ra, 1, z0]); }, rapat = (a, b, m, bal) => { for (let i = 0; i <= m; i++) { const t = bal ? 1 - Math.pow(1 - i / m, 1.7) : Math.pow(i / m, 1.7); kol.push([a + (b - a) * t, 0]); } };
  rapat(Zr, -zw - ra, N(8), 0); busur(-zw); kol.push([-zw + ra, 0]); ruas(-zw + ra, zw - ra, N(30)); busur(zw); rapat(zw + ra, Zf, N(9), 1);
  const bawah = ([z, a, z0]) => a ? Math.max(c.yb(z), yw + Math.sqrt(Math.max(0, ra * ra - (z - z0) ** 2))) : c.yb(z), nA = lod ? 6 : 13, nB = lod ? 2 : 3, nC = lod ? 2 : 4;
  for (const s of [1, -1]) {
    const T = (q, d) => { const p = c.P(kol[q][0], d, bawah(kol[q])); p[0] *= s; return p; };
    g.kisi(kol.length - 1, nA, (i, j) => { const p = T(i, j / nA); return [p, UV.sisi(p[2], p[1])]; }); g.kisi(kol.length - 1, nB, (i, j) => { const p = T(i, 1 + j / nB); return [p, UV.sisi(p[2], p[1])]; }); g.kisi(kol.length - 1, nC, (i, j) => { const p = T(i, 2 + j / nC); return [p, UV.atas(kol[i][0], Math.abs(p[0]))]; });
  }
  // muka depan & belakang menutup penampang terakhir
  for (const [Z, uv] of [[Zf, UV.depan], [Zr, UV.belakang]]) { const q = []; for (let j = 0; j <= nA; j++) q.push(j / nA); for (let j = 1; j <= nB; j++) q.push(1 + j / nB); for (let j = 1; j <= nC; j++) q.push(2 + j / nC); const m = lod ? 8 : 14; g.kisi(m, q.length - 1, (i, j) => { const p = c.P(Z, q[j]), x = p[0] * (i / m * 2 - 1); return [[x, p[1], c.ujung(Z, x, p[1])], uv(x, p[1])]; }); }
  M.set({ bone: 0, kind: 1, rough: .1, metal: 0, col: [1, 1, 1] }); g.tuang(M);
  // rongga roda, lantai, dan inti gelap supaya tidak tembus pandang
  M.set({ kind: 0, rough: .9, metal: 0, col: hex('#0b0b0c') });
  for (const z0 of [zw, -zw]) for (const s of [1, -1]) M.grid(lod ? 6 : 12, lod ? 2 : 4, (u, w) => { const a = u * PI, y = yw + Math.sin(a) * (ra + .004), z = z0 - Math.cos(a) * (ra + .004), x0 = c.W(z, Math.max(y, c.yb(z))) - .012, x = x0 + (.42 - x0) * w, ye = c.ye(z), ws = c.ws(z), we = c.we(z), atas = x < we ? ye : x < ws ? ye + (c.ys(z) - ye) * (x - we) / (ws - we) : 9; return [s * x, Math.min(y, atas - .035), z]; });
  M.box([0, .42, 0], [1.0, .50, 2 * (zw - ra) + .1]); M.box([0, .45, (Zr + .35) / 2], [.72, .5, -Zr - .35]); M.box([0, .33, (Zf - .5) / 2], [.72, .28, Zf - .5]); M.box([0, c.yb(0) + .02, 0], [2 * c.W(0, .3) - .06, .03, 2 * (zw - ra)]); M.box([0, c.yb(Zf) + .03, zw + .42], [1.3, .03, .5]); M.box([0, c.yb(Zr) + .03, -zw - .42], [1.3, .03, .5]);
  // tempelan mengikuti permukaan: sudut dalam [z, q] (sisi/atas) atau [x, y] (muka depan/belakang)
  const naik = (p, h) => { const l = Math.hypot(p[0], p[1] - .45) || 1, e = p[2] > Zf - .5 ? .6 : p[2] < Zr + .4 ? -.6 : 0; return [p[0] + p[0] / l * h, p[1] + (p[1] - .45) / l * h, p[2] + e * h]; }, bil = (Q, u, w) => [0, 1].map(k => (Q[0][k] * (1 - u) + Q[1][k] * u) * (1 - w) + (Q[3][k] * (1 - u) + Q[2][k] * u) * w);
  const A = { M, c, lod, tempel: (Q, h, nu = 5, nv = 4, sisi = [1, -1]) => { for (const s of sisi) M.grid(lod ? 3 : nu, lod ? 2 : nv, (u, w) => { const [z, q] = bil(Q, u, w), p = naik(c.P(z, q), h); return [p[0] * s, p[1], p[2]]; }); }, muka: (Q, h, dep = 1, cermin = true) => { for (const s of cermin ? [1, -1] : [1]) M.grid(lod ? 3 : 6, 2, (u, w) => { const [x, y] = bil(Q, u, w); return [x * s, y, c.ujung(dep ? Zf : Zr, x, y) + (dep ? h : -h)]; }); },
    // spatbor tambahan di atas lengkung roda, dengan baut
    spatbor: (z0, tebal, lebar, warna, baut) => { for (const s of [1, -1]) { M.set(warna); M.grid(lod ? 10 : 22, 4, (u, w) => { const a = -.22 + u * (PI + .44), r = ra + li([.0, -.004, .02, lebar * .72, lebar], w), y = yw + Math.sin(a) * r, z = z0 - Math.cos(a) * r, yy = Math.max(y, c.yb(z)); return [s * (c.W(z, Math.min(yy, c.ys(z))) + li([-.06, tebal, tebal + .008, tebal * .62, -.004], w)), Math.max(y, .10), z]; }); if (baut && !lod) { M.set({ col: hex('#1d1e20'), metal: 0, rough: .4 }); for (let i = 0; i < 9; i++) { const a = .16 + i / 8 * (PI - .32), r = ra + lebar * .78, y = yw + Math.sin(a) * r, z = z0 - Math.cos(a) * r, x = s * (c.W(z, Math.min(y, c.ys(z))) + tebal * .48); M.cyl([x, y, z], [x + s * .016, y + .004, z], .017, .013, 6); } M.set({ metal: 0 }); } } },
    // sayap berpenampang airfoil: tinggi, z depan, lebar, panjang tali, kemiringan
    bilah: (y, z, w, ch, mi, col, sudut = 0) => { M.set({ kind: 0, col, rough: .5, metal: 0 }); const pf = [[0, 0], [.1, .055], [.35, .075], [.7, .045], [1, .0], [.7, -.012], [.35, .002], [.1, -.02], [0, 0]]; M.grid(lod ? 4 : 10, 8, (u, v) => { const a = li(pf.map(q => q[0]), v), b = li(pf.map(q => q[1]), v), x = (u * 2 - 1) * w; return [x, y + b * ch + a * ch * mi + sudut * Math.pow(Math.abs(u * 2 - 1), 3), z - a * ch]; }); for (const s of [1, -1]) M.quad([s * w, y - .01, z], [s * w, y + ch * .09, z - ch * .4], [s * w, y + ch * mi + .01, z - ch], [s * w, y + ch * mi * .5 - .02, z - ch * .6]); },
    kaca: (z, q, col) => { for (const s of [1, -1]) { const p = c.P(z, q); M.set({ kind: 0, col, rough: .12, metal: 0 }); M.box([s * (p[0] + .09), p[1] + .045, p[2] - .01], [.17, .11, .11], .85, .7); M.set({ col: HITAM }); M.box([s * (p[0] + .02), p[1] + .0, p[2]], [.08, .035, .05]); } }, knalpot: (x, y, z, r) => { M.set({ kind: 0, col: hex('#c6c9ce'), metal: .9, rough: .22 }); M.cyl([x, y, z + .3], [x, y, z - .02], r, r, 12, false); M.set({ col: hex('#060606'), metal: 0, rough: .95 }); M.cyl([x, y, z + .05], [x, y, z + .02], r * .9, r * .9, 12); } };
  const cat = h => ({ kind: 0, col: hex(h), rough: .2, metal: .35 }), polos = (h, r = .4) => ({ kind: 0, col: hex(h), rough: r, metal: 0 }), lampu = (h = '#ffffff') => ({ kind: 3, col: hex(h), rough: .1, metal: 0 }), merah = { kind: 4, col: hex('#e0101a'), rough: .12, metal: 0 };
  RAKIT[k.id](A, { cat, polos, lampu, merah }, k); M.X = null;
  for (let w = 0; w < 4; w++) roda(M, 1 + w, w % 2 ? -1 : 1, k.roda, w > 1); for (let w = 0; w < 4; w++) { const s = w % 2 ? -1 : 1; M.set({ bone: 5 + w, kind: 0, col: hex(k.roda.rem), rough: .3, metal: 0 }); M.box([s * .0015, .0085, -.0118], [.007, .0135, .008]); M.set({ col: hex('#3a3c40'), rough: .5 }); M.cyl([-s * .03, 0, 0], [-s * .004, 0, 0], .004, .004, 6); }
  return M.data();
}
const RAKIT = {
  lb({ M, c, lod, tempel, muka, spatbor, bilah, kaca }, { cat, polos, lampu, merah }, k) {
    const karbon = () => M.set({ kind: 0, col: KARBON, rough: .5, metal: 0 }), dua = f => { for (const s of [1, -1]) f(s); }, lempeng = (P, t = .014) => dua(s => { const A = P.map(([x, y, z]) => [s * x, y, z]), B = P.map(([x, y, z]) => [s * (x + t), y, z]); M.quad(...A); M.quad(...B); if (!lod) for (let i = 0; i < 4; i++) M.quad(A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]); });
    // lampu depan pipih dengan garis cahaya bercabang
    M.set(polos('#0a0b0d', .1)); tempel([[2.14, .74], [1.70, .80], [1.66, 1.02], [2.02, 1.30]], .008, 7, 5); M.set(polos('#8b939c', .12)); tempel([[2.06, .86], [1.80, .86], [1.78, .98], [2.02, 1.10]], .013, 5, 3); M.set(lampu('#f2f7ff')); tempel([[2.09, .79], [1.92, .88], [1.915, .925], [2.085, .85]], .021, 5, 1); tempel([[1.92, .88], [1.75, .84], [1.75, .872], [1.915, .92]], .021, 3, 1); tempel([[1.92, .905], [1.79, 1.03], [1.78, .995], [1.91, .88]], .021, 3, 1);
    // lampu belakang
    M.set({ kind: 0, col: hex('#070708'), rough: .3, metal: 0 }); muka([[0, .50], [.88, .50], [.84, .78], [0, .78]], .006, 0); M.set(merah); for (const [x0, x1, y0, y1] of [[.46, .64, .64, .64], [.64, .84, .64, .72], [.64, .84, .64, .565]]) muka([[x0, y0 - .014], [x1, y1 - .014], [x1, y1 + .014], [x0, y0 + .014]], .014, 0);
    // spatbor lebar berbaut, sewarna bodi
    spatbor(c.zw, .070, .125, cat(k.a), true); spatbor(-c.zw, .092, .15, cat(k.a), true);
    // bilah depan, sirip sudut, rok samping yang naik di depan roda belakang, difuser
    karbon(); M.grid(18, 1, (u, w) => { const x = (u * 2 - 1) * 1.03, t = Math.abs(u * 2 - 1); return [x, .075 + .02 * t * t, c.ujung(c.Zf, x * .76, .11) + (-.45 + .57 * w)]; }); M.grid(18, 1, (u, w) => { const x = (u * 2 - 1) * 1.03, t = Math.abs(u * 2 - 1); return [x, .060 + .035 * w + .02 * t * t, c.ujung(c.Zf, x * .76, .11) + .12]; });
    lempeng([[1.02, .08, 2.12], [1.02, .08, 1.74], [1.03, .40, 1.72], [1.02, .20, 2.06]]); lempeng([[.90, .30, 2.10], [1.00, .34, 1.78], [1.01, .385, 1.76], [.91, .335, 2.10]], .05); lempeng([[.62, .09, 2.40], [.62, .09, 2.18], [.64, .30, 2.22], [.63, .20, 2.36]]);
    dua(s => { M.box([s * 1.03, .095, .02], [.17, .022, 1.95]); M.box([s * .955, .15, .02], [.03, .10, 1.80]); }); lempeng([[1.085, .09, -.55], [1.085, .09, -.93], [1.075, .36, -.95], [1.085, .15, -.70]]);
    lempeng([[1.02, .16, -1.76], [.96, .16, -2.36], [.97, .52, -2.40], [1.03, .34, -1.80]]); lempeng([[1.00, .50, -1.95], [.95, .55, -2.38], [.96, .60, -2.38], [1.01, .545, -1.94]], .05); for (const x of [.14, .36, .58, .80]) dua(s => M.box([s * x, .22, c.Zr + .08], [.014, .22, .46])); M.box([0, .17, c.Zr + .14], [1.76, .02, .40]);
    // lubang udara samping: rongga hitam dengan bilah tegak
    dua(s => { M.set({ kind: 0, col: hex('#050506'), rough: .8, metal: 0 }); M.grid(lod ? 3 : 7, lod ? 2 : 6, (u, w) => { const z = -.40 - .54 * u, y0 = .36 - .10 * u, y1 = .40 + .40 * Math.min(1, u * 1.7), y = y0 + (y1 - y0) * w; return [s * (c.W(z, y) + .012), y, z]; }); M.set({ col: hex('#26282b'), rough: .5 }); if (!lod) for (let i = 1; i < 5; i++) { const t = i / 5, z0 = -.40 - .53 * t; M.box([s * (c.W(z0, .4) + .016), .40 + .10 * t, z0], [.012, .16 + .24 * t, .012]); } });
    // sayap besar: bilah utama, bibir belakang, pelat ujung menggantung, dua tiang
    bilah(1.20, -1.96, 1.0, .44, .13, KARBON, -.02); bilah(1.275, -2.33, 1.0, .12, .5, KARBON, -.02); karbon(); lempeng([[1.0, 1.03, -2.10], [1.0, 1.10, -2.50], [1.0, 1.36, -2.50], [1.0, 1.23, -1.94]], .016); for (const x of [.50]) lempeng([[x, .88, -1.92], [x, .84, -2.24], [x, 1.215, -2.30], [x, 1.215, -2.10]], .022); if (!lod) for (const x of [.25, .74]) lempeng([[x, 1.15, -2.02], [x, 1.17, -2.36], [x, 1.24, -2.36], [x, 1.215, -2.0]], .01);
    // knalpot, kisi mesin, spion
    for (const x of [-.12, -.04, .04, .12]) { M.set({ kind: 0, col: hex('#7d8188'), metal: .9, rough: .25 }); M.cyl([x, .42, c.Zr + .2], [x, .42, c.Zr - .03], .038, .038, 10, false); M.set({ col: hex('#050505'), metal: 0 }); M.cyl([x, .42, c.Zr + .04], [x, .42, c.Zr + .02], .035, .035, 10); }
    M.set({ kind: 0, col: KARBON, rough: .85, metal: 0 }); for (let i = 0; i < 6; i++) { const z = -.80 - i * .19, y = c.yc(z) + .012; M.grid(4, 1, (u, w) => [(u * 2 - 1) * (.42 - i * .02), y + w * .04 - .03 * Math.abs(u * 2 - 1), z - w * .15]); }
    kaca(.80, 1.02, hex(k.a)); plat(M, [0, .645, c.Zr + c.ekor(.645) - .020], -1, 2); tulisan(M, c, -.42, .80, .165, .275, .820, .908); tulisan(M, c, -2.16, -1.86, .60, .70, .912, .996);
    // pita di atas kaca depan
    M.set({ kind: 1, col: [1, 1, 1], rough: .2, metal: 0 }); { const o = M.nv; M.grid(8, 2, (u, w) => { const x = (1 - 2 * u) * .47, z = .30 + .13 * w, h = c.we(z), y = c.ye(z) + (c.yc(z) - c.ye(z)) * (1 - (x / h) ** 2); return [x, y + .006, z]; }); for (let i = o; i < M.nv; i++) { M.t[i * 2] = .748 + (1 - M.t[i * 2]) * .25; M.t[i * 2 + 1] = .818 + M.t[i * 2 + 1] * .068; } }
  },
};
function plat(M, [x, y, z], s) { M.set({ kind: 1, col: [1, 1, 1], rough: .3, metal: 0 }); M.quad([x + s * .165, y - .055, z], [x - s * .165, y - .055, z], [x - s * .165, y + .055, z], [x + s * .165, y + .055, z], [.998, .998, .752, .902]); }
// stiker di kedua sisi, terbaca benar dari kiri maupun kanan
function tulisan(M, c, za, zb, ya, yb, v0, v1) { M.set({ kind: 1, col: [1, 1, 1], rough: .1, metal: 0 }); for (const s of [1, -1]) { const o = M.nv; M.grid(8, 2, (u, w) => { const z = s > 0 ? zb + (za - zb) * u : za + (zb - za) * u, y = yb + (ya - yb) * w; return [s * (c.W(z, y) + .006), y, z]; }); for (let i = o; i < M.nv; i++) { M.t[i * 2] = .004 + M.t[i * 2] * .72; M.t[i * 2 + 1] = v0 + M.t[i * 2 + 1] * (v1 - v0); } } }
function roda(M, bone, s, g, blk) {
  const R = S.r, W = .013, rr = .0247; M.set({ bone, kind: 2, col: KARET, rough: .8, metal: 0 }); M.lathe([[s * W * .9, rr - .0004], [s * W, .0262], [s * W * .99, .0288], [s * W * .8, R - .0002], [s * W * .4, R], [-s * W * .4, R], [-s * W * .8, R - .0002], [-s * W, .0285], [-s * W * .9, rr]], M.lod ? 14 : 34);
  const f = W * .93; M.set({ kind: 0, col: hex(g.bibir), rough: .18, metal: .85 }); M.lathe([[s * f, rr], [s * (f + .0004), rr - .0009], [s * (f - .0012), rr - .0017], [s * (f - g.dalam), rr - .0026]], 30); M.set({ col: hex('#0c0c0d'), rough: .9, metal: 0 }); M.lathe([[s * (f - g.dalam), rr - .0026], [s * (-W * .5), rr - .004], [s * (-W * .55), 0]], 18); M.set({ col: hex('#8c8f94'), rough: .35, metal: .8 }); M.lathe([[s * -.0008, .0165], [s * .0008, .0163], [s * .0008, .006]], 22);
  const n = g.jari, kem = g.ganda || 0; M.set({ col: hex(g.velg), rough: g.kasar ?? .3, metal: g.logam ?? .5 }); for (let i = 0; i < n; i++) for (const e of kem ? [-1, 1] : [0]) { const a = i / n * 2 * PI, co = Math.cos(a), si = Math.sin(a); M.X = p => [p[0], p[1] * co - p[2] * si, p[1] * si + p[2] * co]; const x0 = s * (f - g.dalam * .75 - .0006), x1 = s * (f - .0016), o = kem * e, D = [[x0, .0035, o * .35 - g.l0], [x1, rr - .0018, o - g.l1], [x1, rr - .0018, o + g.l1], [x0, .0035, o * .35 + g.l0]], b = D.map(p => [p[0] - s * .0035, p[1], p[2] * 1.12]); M.quad(...D); if (!M.lod) { M.quad(D[0], D[1], b[1], b[0]); M.quad(D[3], D[2], b[2], b[3]); } M.X = null; }
  M.cyl([s * (f - g.dalam - .002), 0, 0], [s * (f - g.dalam * .72), 0, 0], .0058, .0050, 14); M.set({ col: hex(g.mur), rough: .3, metal: .7 }); M.cyl([s * (f - g.dalam * .72), 0, 0], [s * (f - g.dalam * .72 + .0016), 0, 0], .0022, .0018, 6); if (!M.lod) for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3; M.cyl([s * (f - g.dalam * .74), Math.cos(a) * .0039, Math.sin(a) * .0039], [s * (f - g.dalam * .74 + .001), Math.cos(a) * .0039, Math.sin(a) * .0039], .0006, .0006, 5); } M.set({ metal: 0 });
}
// ---- cat & grafis
const LAT = "'Saira Condensed','Arial Narrow',sans-serif";
export const siap = () => document.fonts.load(`800 40px ${LAT}`).catch(() => { });
export function kulit(k) {
  const c = siapkan(k.id), cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'); g.lineJoin = 'round'; g.fillStyle = k.a; g.fillRect(0, 0, 1024, 1024);
  const alur = (f, P) => { g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...f(...p))); }, isi = (f, w, P) => { g.fillStyle = w; alur(f, P); g.closePath(); g.fill(); }, garis = (f, w, t, P, tutup) => { g.strokeStyle = w; g.lineWidth = t; alur(f, P); if (tutup) g.closePath(); g.stroke(); }, s = UV.sisi, a = UV.atas, d = UV.depan, b = UV.belakang;
  const lengkung = (z0, z1, f, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const z = z0 + (z1 - z0) * i / n; return [z, f(z)]; }), kl = (y0, y1, A, B) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, A); q.addColorStop(1, B); return q; };
  // kaca samping: tepi bawah mengikuti garis bahu, tepi atas mengikuti rel atap
  const jendela = (b0, b1, t0, t1, tepi = '#101113') => { const P = m => [...lengkung(b0 - m, b1 + m, z => c.ys(z) + .028 - m * .8), ...lengkung(t1 + m * .6, t0 - m * .6, z => c.ye(z) - .040 + m * .8)]; isi(s, tepi, P(.022)); isi(s, kl(s(0, 1.25)[1], s(0, .88)[1], '#39424d', '#0a0c10'), P(0)); };
  const kacaAtas = (z0, z1, m0, m1, tepi = '#0d0e10') => { const P = e => [[z0 - e, -.03], ...lengkung(z0 - e, z1 + e, z => c.we(z) - m0 + (m0 - m1) * (z - z0) / (z1 - z0) + e), [z1 + e, -.03]]; isi(a, tepi, P(.025)); const q = g.createLinearGradient(a(z0, 0)[0], 0, a(z1, 0)[0], 0); q.addColorStop(0, z0 > 0 ? '#2a323b' : '#0b0d11'); q.addColorStop(1, z0 > 0 ? '#0a0c10' : '#2a323b'); isi(a, q, P(0)); };
  const celah = (P, f = s, w = '#0009') => garis(f, w, 1.6, P), pintu = (z0, z1, m = 0) => celah([...lengkung(z0 + m, z0, () => 0, 1).map((_, i) => [z0 + (i ? 0 : m), i ? .34 : c.ys(z0) + .01]), [z0 - .03, .24], [z1 + .05, .24], [z1, .40], [z1 - .01, c.ys(z1) + .01]]), gagang = (z, y) => isi(s, '#0006', [[z, y], [z - .16, y + .004], [z - .16, y + .032], [z, y + .028]]);
  LUKIS[k.id]({ g, c, k, s, a, d, b, isi, garis, jendela, kacaAtas, celah, pintu, gagang, lengkung });
  return cv;
}
const LUKIS = {
  lb({ g, c, k, s, a, d, b, isi, garis, jendela, kacaAtas, celah }) {
    const H = '#0a0a0c', jala = (f, x0, x1, y0, y1, n) => { g.save(); g.strokeStyle = '#2b2d31'; g.lineWidth = 1.2; for (let i = -n; i <= n * 2; i++) { const t = i / n, dx = (y1 - y0) * .6; garis(f, '#2b2d31', 1.2, [[x0 + (x1 - x0) * t, y0], [x0 + (x1 - x0) * t + dx, y1]]); garis(f, '#2b2d31', 1.2, [[x0 + (x1 - x0) * t + dx, y0], [x0 + (x1 - x0) * t, y1]]); } g.restore(); }, kisi = (f, P, x0, x1, y0, y1, n) => { isi(f, H, P); g.save(); g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...f(...p))); g.clip(); jala(f, x0, x1, y0, y1, n); g.restore(); };
    // sisi: rok hitam, jendela lancip, sambungan pintu, bayangan rusuk
    isi(s, H, [[-2.5, .155], [2.5, .135], [2.5, .02], [-2.5, .02]]); jendela(-.60, 1.02, -.34, .32); isi(s, H, [[-.40, .82], [-.47, .82], [-.30, 1.09], [-.22, 1.09]]); celah([[.66, .77], [.60, .30], [.50, .20], [-.34, .20], [-.40, .40], [-.60, .84]]); isi(s, H, [[-.42, .36], [-.56, .72], [-.68, .80], [-.96, .80], [-.96, .27]]); isi(s, H, [[-2.02, .58], [-2.5, .52], [-2.5, .74], [-2.08, .70]]); isi(s, '#0007', [[.42, .64], [.26, .67], [.26, .69], [.42, .66]]);
    // kap & atap: dua lubang besar bersudut, dua celah kecil di dekat kaca
    kacaAtas(.36, 1.27, .035, .08); celah([[1.31, 0], [1.33, .58], [1.72, .56], [2.06, .30], [2.20, .06], [2.21, 0]], a); isi(a, H, [[1.52, .15], [1.80, .20], [1.86, .36], [1.62, .47], [1.55, .40]]); isi(a, H, [[1.36, .30], [1.44, .27], [1.45, .47], [1.38, .52]]); garis(a, '#0004', 2, [[1.36, .10], [2.16, .05]]); garis(a, '#0003', 2, [[.30, .16], [-.50, .13]]);
    isi(a, H, [[-.58, -.03], [-.66, .36], [-1.90, .47], [-2.05, -.03]]); isi(a, H, [[-.66, .43], [-1.20, .60], [-1.62, .60], [-1.05, .43]]); garis(a, '#34373c', 2, [[-.62, .02], [-2.0, .02]]); celah([[-1.98, 0], [-1.86, .52], [-1.5, .64]], a);
    // muka depan: celah tengah tipis, dua lubang besar berjala, bibir hitam
    isi(d, H, [[-1.1, .125], [1.1, .125], [1.1, 0], [-1.1, 0]]); kisi(d, [[-.30, .135], [.30, .135], [.24, .205], [-.24, .205]], -.32, .32, .13, .21, 16); for (const e of [-1, 1]) { kisi(d, [[e * .36, .135], [e * .86, .135], [e * .88, .30], [e * .74, .325], [e * .46, .25]], .3 * e, .9 * e, .13, .33, 14); isi(d, k.a, [[e * .60, .13], [e * .635, .13], [e * .60, .33], [e * .565, .33]]); garis(d, '#0006', 2, [[e * .10, .30], [e * .56, .345], [e * .80, .345]]); }
    // belakang
    isi(b, H, [[-1.1, .52], [-.92, .52], [-.86, .80], [.86, .80], [.92, .52], [1.1, .52], [1.1, 0], [-1.1, 0]]); for (const e of [-1, 1]) isi(b, k.a, [[e * 1.1, .36], [e * .80, .36], [e * .66, .52], [e * 1.1, .52]]); jala(b, -.5, .5, .52, .76, 22);
    // tulisan
    const teks = (t, x, y, px, w, warna, rata = 'center') => { g.fillStyle = warna; g.font = `italic 800 ${px}px ${LAT}`; g.textAlign = rata; g.textBaseline = 'middle'; g.fillText(t, x, y, w); }, gelap = '#0c0d0f'; g.fillStyle = k.a; g.fillRect(0, 836, 756, 188); g.font = `italic 800 84px ${LAT}`; { const w = g.measureText('LATERIT').width, q = g.measureText('PERFORMANCE').width, f = Math.min(1, 690 / (w + q + 50)); teks('LATERIT', 12, 884, 84, w * f, gelap, 'left'); teks('+', 12 + w * f + 25, 880, 70, 50, gelap); teks('PERFORMANCE', 12 + w * f + 50, 884, 84, q * f, gelap, 'left'); } g.save(); g.translate(376, 980); g.scale(2.3, 1); teks('LTR-R', 0, 0, 92, 300, gelap); g.restore();
    g.fillStyle = H; g.fillRect(764, 834, 260, 78); teks('LATERIT PERFORMANCE', 894, 873, 36, 236, '#e9ebee'); g.fillStyle = '#f4f3ea'; g.fillRect(764, 918, 260, 106); teks('LTR 10', 896, 973, 66, 236, '#15171a');
  },
};
