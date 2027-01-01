// Model mobil: stadium truck 1/10 dengan spatbor lebar. Semua bagian dalam satu mesh bertulang (1 draw call per mobil).
import { Mesh, hex, VSIZE } from './bentuk.js';
import { SPEK as S } from './fisika.js';
import { ASPAL, PEMULA } from './trek.js';
// tulang: 0 sasis/bodi, 1-4 roda, 5-8 porok+gardan, 9-12 lengan, 13-16 tabung peredam, 17-20 per + batang
// 21 antena (lentur), 22 bendera (lentur + berkibar)
export const NT = 23, ANT = { x: .047, y: .088, z: -.098, p: .225 };
const ST = [ // z | bawah w,y | bibir spatbor w,y | bahu/lembah w,y | tepi atap/tonjolan kap w,y | y tengah
  [.212, .046, -.014, .054, -.002, .05, .008, .034, .013, .015], [.206, .058, -.016, .068, .008, .062, .020, .038, .025, .027], [.192, .064, -.009, .079, .026, .069, .034, .041, .037, .040],
  [.168, .064, .008, .085, .047, .071, .043, .043, .048, .0525], [.13, .065, .015, .089, .0565, .073, .049, .045, .0555, .0605], [.102, .072, .009, .097, .054, .075, .051, .047, .060, .0645], [.088, .088, -.012, .101, .046, .078, .052, .05, .0615, .066],
  [.073, .089, -.021, .098, .040, .081, .054, .059, .064, .068], [.062, .088, -.022, .094, .038, .082, .0555, .067, .067, .071], [.002, .085, -.023, .088, .040, .083, .056, .061, .0955, .1005], [-.03, .085, -.023, .087, .042, .082, .056, .0605, .0985, .1035],
  [-.068, .087, -.023, .091, .046, .082, .057, .06, .0965, .1015], [-.086, .089, -.019, .098, .051, .082, .0585, .059, .0945, .0995], [-.099, .090, .010, .102, .056, .082, .061, .058, .0925, .0975], [-.12, .090, .034, .104, .061, .082, .0645, .057, .0885, .0935],
  [-.16, .090, .041, .104, .063, .080, .066, .055, .080, .085], [-.194, .086, .037, .097, .056, .077, .0605, .053, .069, .074], [-.208, .080, .032, .086, .048, .072, .053, .05, .059, .063]];
const ZA = .212, ZB = -.208;
const crv = (a, b, c, d, t) => { const m0 = (c - a) / 2, m1 = (d - b) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c + (t3 - t2) * m1; };
function penampang(z) { let i = 0; while (i < ST.length - 2 && ST[i + 1][0] > z) i++; const b = ST[i], c = ST[i + 1], a = ST[Math.max(0, i - 1)], d = ST[Math.min(ST.length - 1, i + 2)], t = Math.max(0, Math.min(1, (z - b[0]) / (c[0] - b[0]))); return b.map((_, k) => k ? (b[k] + (c[k] - b[k]) * t) * .5 + crv(a[k], b[k], c[k], d[k], t) * .5 : z); }
const PV = [0, .22, .42, .47, .66, .72, 1];           // v tetap: bawah, tengah sisi, bibir spatbor, bahu, tepi atap, atap, tengah
export function kulit(u, v, angkat = 0) {               // u 0 (belakang)..1 (depan), v 0 (kiri bawah)...5 (tengah)..1 (kanan bawah)
  const z = ZB + (ZA - ZB) * u, s = v <= .5 ? 1 : -1, w = Math.min(1, (v <= .5 ? v : 1 - v) * 2), q = penampang(z);
  const A = [[q[1], q[2]], [(q[1] + q[3]) / 2 * .985, q[2] + (q[4] - q[2]) * .52], [q[3], q[4]], [q[5], q[6]], [q[7] * 1.02, q[8] - (q[8] - q[6]) * .06], [q[7] * .93, q[8] + (q[9] - q[8]) * .4], [0, q[9]]];
  let i = 0; while (i < 5 && PV[i + 1] < w) i++; const t = (w - PV[i]) / (PV[i + 1] - PV[i]), p = [s * (A[i][0] + (A[i + 1][0] - A[i][0]) * t), A[i][1] + (A[i + 1][1] - A[i][1]) * t + (i === 5 ? (q[9] - A[5][1]) * (Math.sin(t * Math.PI / 2) - t) : 0), z];
  if (angkat) { const l = Math.hypot(p[0], (p[1] - .01) * 1.6, (z > .15 ? (z - .15) * 2.5 : 0)) || 1; p[0] += p[0] / l * angkat; p[1] += (p[1] - .01) * 1.6 / l * angkat; p[2] += (z > .15 ? (z - .15) * 2.5 : z < -.18 ? -.05 : 0) / l * angkat; } return p;
}
const HITAM = hex('#1a1b1d'), KARET = hex('#1e1d1c'), LOGAM = hex('#c9ccd0'), ABU = hex('#6e7278');
// antena + bendera; mobil touring memakai mesh terpisah (tulang 21/22 dipindah & diperkecil ke k.ant), warnanya dari uC0 (jenis 7)
export function antena(M, lod, bendera, dasar = 0, jenis = 0) {
  const { x, y, z, p } = ANT, n = lod ? 4 : 9; M.set({ bone: dasar, kind: 0, col: HITAM, rough: .45, metal: 0 }); M.cyl([x, y - .012, z], [x, y + .012, z], .0062, .0042, 8); M.set({ bone: 21, col: hex('#e9ebee'), rough: .3 }); for (let i = 0; i < n; i++) M.cyl([x, y + p * i / n, z], [x, y + p * (i + 1) / n, z], .0021, .0021, lod ? 4 : 6, i === n - 1); M.set({ col: hex('#d3121c') }); M.cyl([x, y + p - .003, z], [x, y + p + .007, z], .0042, .0036, 7);
    const fl = (u0, u1, col) => { M.set({ bone: 22, col, rough: .7 }); const st = M.nv, a = lod ? 3 : 7; M.grid(a, 2, (u, w) => { const t = u0 + (u1 - u0) * u; return [x, y + p - .008 - (w * (1 - t) + t * .5) * .078, z - .002 - t * .125]; }); for (let i = st; i < M.nv; i++) M.t[i * 2] = u0 + (u1 - u0) * M.t[i * 2]; }; fl(0, .2, hex('#ffffff')); M.set({ kind: jenis }); fl(.2, 1, bendera);
}
export function modelAntena(lod) { const M = new Mesh(); M.lod = lod; antena(M, lod, [1, 1, 1], 21, 7); return M.data(); }
export function modelMobil(aksen = '#1f6fff', lod = 0, aksenB, bendera = '#ff5a12') {
  const M = new Mesh(); M.lod = lod; const AK = hex(aksen), U = z => (z - ZB) / (ZA - ZB);
  // --- bodi lexan
  M.set({ bone: 0, kind: 1, rough: .1, metal: 0, col: [1, 1, 1] }); { const NU = lod ? 30 : 60, vs = []; for (let k = 0; k < 6; k++) { const n = (lod ? [1, 1, 1, 1, 1, 2] : [2, 3, 1, 3, 1, 4])[k]; for (let j = 0; j < n; j++) vs.push(PV[k] + (PV[k + 1] - PV[k]) * j / n); } vs.push(1); const full = [...vs.map(q => q / 2), ...vs.slice(0, -1).reverse().map(q => 1 - q / 2)], st = M.nv; M.grid(NU, full.length - 1, (u, w) => { const t = w * (full.length - 1), i = Math.min(full.length - 2, Math.floor(t)); return kulit(u, full[i] + (full[i + 1] - full[i]) * (t - i)); });
    for (let j = 0; j < full.length; j++) for (let i = 0; i <= NU; i++) M.t[(st + j * (NU + 1) + i) * 2 + 1] = full[j] * .84; }  // uv.y bodi memakai 0...84 tekstur
  M.set({ kind: 0, col: HITAM, rough: .35 }); for (const u of [0, 1]) { const o = M.nv; for (let j = 0; j <= 16; j++) M.v(kulit(u, j / 16), [0, .1, u ? 1 : -1]); for (let j = 1; j < 16; j++) M.i.push(o, o + j, o + j + 1); }
  // tempelan mengikuti lekuk bodi: gril, lampu, lampu belakang
  const tempel = (za, zb, va, vb, h, nu = 5, nv = 3, miring = 0) => M.grid(nu, nv, (u, w) => { const v = va + (vb - va) * w; return kulit(U(za + (zb - za) * u + miring * w), v, h); });
  M.set({ col: hex('#08090a'), rough: .5 }); tempel(.2115, .197, .335, .665, .0009, 3, 16); if (!lod) { M.set({ col: hex('#4a4d52'), rough: .4 }); for (let i = 1; i < 14; i++) tempel(.211, .1975, .335 + i * .0236, .3385 + i * .0236, .0014, 3, 1); for (const z of [.2085, .2045, .2005]) tempel(z, z - .0008, .335, .665, .0014, 1, 16); }
  for (const s of [0, 1]) { const V = v => s ? 1 - v : v; M.set({ kind: 0, col: hex('#0a0b0d'), rough: .15 }); tempel(.206, .176, V(.185), V(.265), .0012, 6, 4, -.004); M.set({ col: hex('#f3f6fa'), rough: .06, metal: .35 }); tempel(.204, .189, V(.2), V(.225), .002, 4, 2, -.002); tempel(.2025, .187, V(.232), V(.254), .002, 4, 2, -.002); M.set({ col: hex('#ff9d16'), metal: 0, rough: .15 }); tempel(.187, .178, V(.196), V(.236), .002, 3, 2, -.002); M.set({ col: hex('#e01212'), rough: .15 }); tempel(-.2075, -.196, V(.12), V(.195), .0012, 3, 3); }
  // sayap belakang bertingkat dengan empat sirip
  const wy = .083, bilah = (z0, z1, y0, y1, kind) => { M.set({ kind, col: kind ? [1, 1, 1] : HITAM, rough: kind ? .2 : .38, metal: 0 }); const f0 = M.nv; M.grid(6, 3, (u, w) => [.088 - .176 * u, y0 + (y1 - y0) * w - Math.sin(w * Math.PI) * .0022 + Math.abs(u - .5) ** 3 * .02, z0 + (z1 - z0) * w]); if (kind) for (let i = f0; i < M.nv; i++) M.t[i * 2 + 1] = .86 + M.t[i * 2 + 1] * .13; M.set({ kind: 0, col: HITAM }); M.grid(6, 3, (u, w) => [.088 - .176 * u, y0 + (y1 - y0) * w - Math.sin(w * Math.PI) * .0022 + Math.abs(u - .5) ** 3 * .02 - .0022, z0 + (z1 - z0) * w]); };
  bilah(-.168, -.186, wy, wy + .003, 0); bilah(-.19, -.214, wy + .003, wy + .010, 1); bilah(-.218, -.234, wy + .011, wy + .021, 0);
  M.set({ kind: 0, col: HITAM, rough: .38 }); for (const x of [-.0885, -.031, .031, .0885]) { const o = [[-.16, wy + .003], [-.162, wy - .006], [-.196, wy - .010], [-.238, wy + .010], [-.24, wy + .026], [-.2, wy + .013]]; for (const e of [-.001, .001]) { const b = M.nv; for (const [z, y] of o) M.v([x + e, y, z], [Math.sign(e), 0, 0]); for (let i = 1; i < 5; i++) M.i.push(b, b + i, b + i + 1); } for (let i = 0; i < 6; i++) { const [a, y] = o[i], [c, d] = o[(i + 1) % 6]; M.quad([x - .001, y, a], [x + .001, y, a], [x + .001, d, c], [x - .001, d, c]); } }
  for (const s of [1, -1]) M.cyl([s * .031, .06, -.186], [s * .031, wy - .004, -.196], .004, .0035, 6);
  // antena: dudukan, tabung lentur, tutup, dan bendera segitiga
  antena(M, lod, hex(bendera));
  // --- sasis
  M.set({ bone: 0, kind: 0, metal: 0, rough: .55, col: HITAM }); M.box([0, -.03, 0], [.1, .006, .33]); M.box([.052, -.02, 0], [.006, .022, .25]); M.box([-.052, -.02, 0], [.006, .022, .25]);
  // bemper depan: pelat abu-abu berlubang + pipa
  M.set({ col: ABU, rough: .42, metal: .25 }); M.grid(6, 5, (u, w) => { const x = (u - .5) * (.118 - w * .03); return [x, -.034 + w * .021, .186 + w * .036 + (1 - Math.abs(u - .5) * 2) * .004]; }); M.set({ col: hex('#0c0d0e'), metal: 0 }); for (const x of [-.026, 0, .026]) M.box([x, -.0235, .2075], [.016, .004, .004]);
  M.set({ col: HITAM, rough: .45 }); M.box([0, -.012, .224], [.082, .011, .01]); { const pt = [[.044, -.014, .222], [.047, .008, .23], [.04, .015, .234], [0, .017, .238], [-.04, .015, .234], [-.047, .008, .23], [-.044, -.014, .222]]; for (let i = 0; i < 6; i++) M.cyl(pt[i], pt[i + 1], .0036, .0036, 7, false); } for (const s of [1, -1]) M.cyl([s * .056, -.03, .184], [s * .05, -.012, .218], .004, .004, 6);
  // bemper belakang + wheelie bar
  M.box([0, -.012, -.205], [.11, .012, .012]); M.box([0, -.02, -.196], [.05, .02, .03]); for (const s of [1, -1]) { M.cyl([s * .02, -.024, -.2], [s * .02, .001, -.254], .0042, .0036, 6); M.cyl([s * .02, -.006, -.2], [s * .02, .001, -.252], .003, .003, 6); M.set({ col: KARET, rough: .85 }); M.cyl([s * .02 - .007, .001, -.256], [s * .02 + .007, .001, -.256], .0155, .0155, 14); M.set({ col: ABU, rough: .4 }); M.cyl([s * .02 - .0076, .001, -.256], [s * .02 + .0076, .001, -.256], .0075, .0075, 10); M.set({ col: HITAM, rough: .5 }); } M.cyl([-.024, .001, -.256], [.024, .001, -.256], .003, .003, 6);
  M.set({ col: hex('#22252b') }); M.box([.026, -.008, -.005], [.045, .036, .15]);      // baterai
  M.set({ col: AK, rough: .28, metal: .85 }); M.cyl([-.03, -.004, -.1], [-.03, -.004, -.035], .018, .018, 12); for (let i = 0; i < 6; i++) M.cyl([-.03, -.004, -.092 + i * .0095], [-.03, -.004, -.088 + i * .0095], .0195, .0195, 12);
  M.set({ col: hex('#2a2d33'), rough: .5, metal: 0 }); M.box([-.03, -.012, .04], [.034, .028, .045]);
  for (const s of [1, -1]) { M.box([0, -.012, s * S.tz], [.056, .036, .062], .7, .8); M.box([0, s > 0 ? .008 : .018, s * (S.tz + .008)], [.086, .044, .006], 1.18); }   // gardan & menara peredam
  for (let w = 0; w < 4; w++) roda(M, 1 + w, w % 2 ? -1 : 1, AK, w < 2, aksenB);
  kaki(M, AK);
  return M.data();
}
// kaki-kaki yang bergerak (porok, lengan, peredam); AK kosong = warna aksen diisi shader (jenis 8)
export function kaki(M, AK) {
  const lod = M.lod, ak = () => M.set(AK ? { col: AK } : { kind: 8, col: [1, 1, 1] });
  // --- porok roda + gardan
  for (let w = 0; w < 4; w++) { const s = w % 2 ? -1 : 1; M.set({ bone: 5 + w, kind: 0, col: HITAM, rough: .5, metal: 0 }); M.box([-s * .026, 0, 0], [.012, .036, .02]); M.box([-s * .034, .012, 0], [.014, .008, .012]); M.set({ col: LOGAM, metal: .9, rough: .35 }); M.cyl([-s * .034, 0, 0], [-s * .012, 0, 0], .006, .006, 8); }
  // --- lengan: +z lokal dari engsel dalam ke porok
  for (let w = 0; w < 4; w++) { M.set({ bone: 9 + w, col: HITAM, rough: .55, metal: 0 }); const L = .075; for (const k of [1, -1]) M.cyl([k * .021, 0, 0], [k * .009, .001, L], .0055, .0042, 6); M.box([0, 0, L * .35], [.03, .005, .007]); M.box([0, 0, L * .68], [.022, .006, .012]); M.box([0, 0, L], [.022, .01, .008]); M.set({ col: hex('#3c3f45'), metal: .6, rough: .4 }); M.cyl([0, .014, -.012], [0, .014, L + .006], .0042, .0042, 8); M.set({ col: HITAM, metal: 0, rough: .4 }); M.cyl([0, .014, -.012], [0, .014, .004], .0075, .007, 8); M.cyl([0, .014, L - .008], [0, .014, L + .006], .007, .0075, 8); }
  // --- peredam: +z lokal dari atas ke bawah
  for (let w = 0; w < 4; w++) { M.set({ bone: 13 + w, col: hex('#3a3e46'), metal: .75, rough: .3 }); M.cyl([0, 0, -.004], [0, 0, .044], .0068, .0068, 10); ak(); M.cyl([0, 0, -.006], [0, 0, .004], .0082, .0082, 10); M.cyl([0, 0, .012], [0, 0, .017], .0094, .0094, 10); M.cyl([0, 0, .04], [0, 0, .046], .0078, .0078, 10); M.set({ kind: 0 });
    M.set({ bone: 17 + w, col: hex('#d8dade'), metal: .9, rough: .25 }); const n = lod ? 4 : 6, sg = lod ? 4 : 9; M.grid(n * sg, lod ? 3 : 5, (u, v) => { const a = u * n * 6.2831853, b = v * 6.2831853, r = .0102 + Math.cos(b) * .0011; return [Math.cos(a) * r, Math.sin(a) * r, u + Math.sin(b) * .016]; }); M.set({ col: hex('#e8eaee') }); M.cyl([0, 0, .4], [0, 0, 1.02], .0024, .0024, 6, false); M.set({ col: HITAM, metal: 0 }); M.cyl([0, 0, .98], [0, 0, 1.05], .0105, .0095, 10); }
}
function roda(M, bone, s, AK, depan, cincin) {
  const R = S.r, W = depan ? .0255 : .031, lod = M.lod; M.set({ bone, kind: 2, col: KARET, rough: .9, metal: 0 }); const tebal = depan ? 0 : .0036;
  const pr = [[W * .93, .0365]]; const rad = x => R - tebal - Math.pow(Math.abs(x) / W, 3.2) * .0085;
  if (depan) { pr.push([W, .042], [W * .99, .047]); for (const x of lod ? [.95, .5, 0, -.5, -.95] : [.94, .8]) pr.push([x * W, rad(x * W)]); if (!lod) { for (const g of [.62, .22, -.22, -.62]) for (const [d, h] of [[.05, 0], [.035, .0026], [-.035, .0026], [-.05, 0]]) pr.push([(g + d) * W, rad(g * W) - h]); pr.push([-.8 * W, rad(.8 * W)], [-.94 * W, rad(.94 * W)]); } pr.push([-W * .99, .047], [-W, .042]); }
  else { pr.push([W, .042], [W * 1.01, .047]); for (const x of [.95, .6, .2, -.2, -.6, -.95]) pr.push([x * W, rad(x * W)]); pr.push([-W * 1.01, .047], [-W, .042]); }
  pr.push([-W * .93, .0365]); M.lathe(pr, lod ? 16 : 36);
  const blk = (x, th, wx, wt, r0, h, sk) => { const o = []; for (const [r, k] of [[r0, 1.05], [r0 + h, .9]]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + i * wx * k, T = th + (j * wt * k + i * wx * sk) / R, e = rad(X) - rad(x); o.push([X, Math.cos(T) * (r + e), Math.sin(T) * (r + e)]); } M.quad(o[4], o[5], o[6], o[7]); for (let k = 0; k < 4; k++) M.quad(o[k], o[(k + 1) % 4], o[4 + (k + 1) % 4], o[4 + k]); };
  M.col = hex('#272625'); if (depan) { const n = lod ? 0 : 26; for (let i = 0; i < n; i++) for (const e of [1, -1]) blk(e * W * .8, (i + (e > 0 ? 0 : .5)) / n * 6.2831853, .0036, .0044, rad(W * .8) - .001, .0024, e * .9); }
  else { const n = lod ? 12 : 21; for (let i = 0; i < n; i++) { const t = i / n * 6.2831853, h = Math.PI / n; blk(0, t, .0052, .0062, rad(0) - .001, .0048, .25); for (const e of [1, -1]) { blk(e * .0122, t + h, .0050, .0058, rad(.0122) - .001, .0048, e * .25); blk(e * .0238, t + (i % 2 ? .02 : -.02), .0052, .0060, rad(.0238) - .001, .0048, 0); if (!lod) blk(e * .0296, t + h, .0022, .0046, rad(.0296) - .002, .0045, 0); } } }
  // velg plastik hitam: cincin luar, 6 pasang jari, baut
  const f = W - .0005, V = hex('#1f2023'); M.set({ kind: 0, col: cincin ? hex(cincin) : V, rough: .42 }); M.lathe([[s * f * .93, .0372], [s * (f + .0006), .0366], [s * (f + .0004), .0338], [s * (f - .004), .0325], [s * (f - .016), .0315]], 30); M.col = V; M.lathe([[-s * f * .93, .037], [-s * (f - .003), .032], [s * (f - .016), .0315]], 20); M.set({ col: hex('#050506'), rough: .95 }); M.lathe([[s * (f - .0165), .0315], [s * (f - .0165), 0]], 16);
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const a = i / 6 * 6.2831853, c = Math.cos(a), q = Math.sin(a); M.set({ col: hex('#2a2b2f'), rough: .62 }); M.X = p => [p[0], p[1] * c - p[2] * q, p[1] * q + p[2] * c]; const o = [[s * (f - .0055), .007, e * .0005], [s * (f - .001), .0342, e * .0006], [s * (f - .001), .0342, e * .0092], [s * (f - .0055), .007, e * .0042]], b = o.map(p => [s * (f - .015), p[1], p[2]]); M.quad(...o); if (!lod) for (let k = 0; k < 4; k++) M.quad(o[k], o[(k + 1) % 4], b[(k + 1) % 4], b[k]); if (!lod) { M.set({ col: hex('#55585e'), metal: .6 }); M.cyl([s * (f - .001), .0352, e * .0055], [s * (f + .0012), .0352, e * .0055], .0011, .0011, 5); M.set({ metal: 0 }); } M.X = null; }
  M.set({ col: V, rough: .45 }); M.cyl([s * (f - .014), 0, 0], [s * (f - .0045), 0, 0], .0098, .0092, 12); M.set({ col: AK, metal: .85, rough: .28 }); M.cyl([s * (f - .0045), 0, 0], [s * (f + .0005), 0, 0], .0055, .005, 6); M.set({ col: LOGAM, metal: .9 }); M.cyl([s * (f + .0005), 0, 0], [s * (f + .004), 0, 0], .0027, .0027, 6); M.set({ metal: 0 });
}
// ---- corak bodi digambar di kanvas: x = u (kiri belakang, kanan depan), y = v
// semua corak memakai geometri yang sama: bangun sekali dengan warna penanda, lalu ganti byte warnanya
const TANDA = ['#010203', '#020301', '#030102'], dasarMobil = {};
export function modelCorak(k, lod) {
  const c = dasarMobil[k.velg ? lod : lod + 2] ||= modelMobil(TANDA[0], lod, k.velg && TANDA[1], TANDA[2]), b = c.v.slice(0), u = new Uint8Array(b), g = [k.ak, k.velg, k.bendera || k.a].map(h => h && hex(h).map(q => q * 255)), t = TANDA.map(h => { const w = new Uint8Array(3); w.set(hex(h).map(q => q * 255)); return w; });
  for (let i = 0, o = 20; i < c.nv; i++, o += VSIZE) for (let j = 0; j < 3; j++) if (g[j] && u[o] === t[j][0] && u[o + 1] === t[j][1] && u[o + 2] === t[j][2]) { u[o] = g[j][0]; u[o + 1] = g[j][1]; u[o + 2] = g[j][2]; break; }
  return { ...c, v: b };
}
 // warna Agera: [nama, cat, warna kedua & aksen untuk versi GT]
const HUAYRA = [['Biru', '#1267e0', '#0b0f18', '#f4f5f7'], ['Putih', '#eef0f3', '#0f3fb8', '#d8101c'], ['Merah', '#c80a14', '#0c0d10', '#f4f5f7'], ['Oranye', '#ff5a00', '#0d0f14', '#f4f5f7'], ['Kuning', '#ffc400', '#0d0e11', '#d8101c'], ['Hijau', '#0f7a45', '#0b1210', '#ffc708']], hr = ([warna, a, b, c]) => ({ id: 'huayra', nama: 'Huayra R', warna, a, b, c, pola: [5, 0, 0, 0], tx: .083, ant: [.048, .044, -.096, .62], bendera: warna === 'Putih' ? b : a, berkas: 'huayra', lembar: 'huayra', geo: [[.0835, .1285, .0035], [.0825, .1285, .0022]] });
const AGERA = [['Merah', '#d60a12', '#0d0e11', '#f4f5f7'], ['Biru', '#0b43d6', '#0a0d18', '#f4f5f7'], ['Oranye', '#ff5c00', '#0d0f14', '#f4f5f7'], ['Putih', '#eceef1', '#c8101c', '#0d0e11'], ['Kuning', '#ffc400', '#0d0e11', '#d8101c'], ['Hijau', '#0f7a45', '#0b1210', '#ffc708']];
const rs = ([warna, a, b, c]) => ({ id: 'agera', nama: 'Agera RS', warna, a, b: '#111215', c, pola: [4, 0, 0, 0], tx: .0827, ant: [.050, .052, -.092, .62], bendera: b === '#c8101c' ? b : a, berkas: 'agera', lembar: 'agera', geo: [[.0835, .1284, .002], [.0835, .1287, -.0003]] }), gt = ([warna, a, b, c]) => ({ id: 'gt', nama: 'Agera GT', warna, a, b, c, pola: [3, 0, 0, 0], tx: .092, ant: [.050, .052, -.092, .62], bendera: b === '#c8101c' ? b : a, berkas: 'agera-gt', lembar: 'agera', geo: [[.092, .1284, .002], [.0925, .1287, -.0003]] });
// mobil off-road dari model 3D (js/tanah.js): warna = [nama, cat, kedua, aksen, pelek]. pola = [jenis di gl.js, pelek rgb]; geo = [samping, depan-belakang, turun, dudukan atas peredam [x, y, geser]]
const WT = [['Merah', '#d80f18', '#0c0d11', '#ffffff', '#f2f3f5'], ['Biru', '#0b4fe0', '#070b1c', '#ffd400', '#f2f3f5'], ['Oranye', '#ff5a00', '#0d0f14', '#ffffff', '#16181c'], ['Hijau', '#58c400', '#0a0f0c', '#ffffff', '#16181c'], ['Kuning', '#ffc800', '#0d0e12', '#e0101c', '#16181c'], ['Ungu', '#5a18c8', '#0b0714', '#39f0c0', '#16181c']];
const GEO = { buggy: [[.119, .1475, .0118, [.041, .030, .023]], [.119, .1475, 0, [.060, .054, .0305]]], monster: [[.122, .1475, -.012, [.052, .072, -.016]], [.122, .1475, -.012, [.052, .072, .020]]] };
const tanah = (id, nama) => ([warna, a, b, c, pelek]) => ({ id, nama: nama + ' ' + warna, warna, a, b, c, pola: [id === 'buggy' ? 1 : 2, ...hex(pelek).map(v => v ** 2.2)], geo: GEO[id], tx: GEO[id][0][0], ant: id === 'buggy' ? [.045, .046, -.098, .9] : [.074, .098, -.196, .9], berkas: id, lembar: 'tanah', fpv: id === 'monster' && .205 });
// corak matahari & bulan (kuning neon, biru, bintang) untuk semua mobil; sr = [letak z, jari-jari lambang di kap, dasar bodi, tinggi bodi] x10, digambar surya() di gl.js
const SP = ['Surya Purnama', '#e2f200', '#0a2fa8', '#ffffff', '#dcec00'], SR = { lb: [1.42, .30, -.27, .80], agera: [1.40, .30, -.27, .80], gt: [1.40, .30, -.27, .80], huayra: [1.42, .27, -.27, .80], f1: [.98, .10, -.27, .85], civic: [1.30, .24, -.25, .95], ft86: [1.34, .24, -.25, .85], supra: [1.34, .24, -.25, .85], model3: [1.38, .24, -.25, .95], fgt: [1.42, .27, -.27, .80], gt3rs: [1.97, .16, -.25, .85], buggy: [1.22, .13, -.12, .75], monster: [1.32, .34, .46, .80] }, surya = k => ({ ...k, sr: SR[k.id], bendera: '#ff5a12' });
// Ford GT: garis kembar balap; 911 GT3 RS: panel kap & garis pintu. Lembar stikernya satu, dipakai bersama
const FGT = [['Biru', '#0a3fc4', '#f4f5f7', '#0b0f18'], ['Merah', '#d00a12', '#f4f5f7', '#0c0d10'], ['Putih', '#eef0f3', '#0b2f9c', '#d8101c'], ['Biru muda', '#69b4e4', '#ff5e00', '#10203c'], ['Kuning', '#ffc400', '#0d0e11', '#f4f5f7'], ['Hitam', '#14161b', '#ff5a00', '#c9ced6']], fg = ([warna, a, b, c]) => ({ id: 'fgt', nama: 'Ford GT', warna, a, b, c, pola: [6, 0, 0, 0], tx: .0775, ant: [.050, .050, -.092, .62], bendera: warna === 'Hitam' || warna === 'Biru muda' ? b : a, berkas: 'fgt', lembar: 'balap', geo: [[.0775, .1285, -.0007], [.0795, .1285, -.001]] });
const RS3 = [['Putih', '#eef0f3', '#0d0e11', '#d8101c'], ['Hijau', '#4fc21e', '#0d0f12', '#f4f5f7'], ['Biru', '#1f8fe6', '#0b0f18', '#f4f5f7'], ['Oranye', '#ff5200', '#0d0f14', '#f4f5f7'], ['Merah', '#cc0a14', '#0c0d10', '#f4f5f7'], ['Kuning', '#ffcc00', '#0d0e11', '#d8101c']], rs3 = ([warna, a, b, c]) => ({ id: 'gt3rs', nama: '911 GT3 RS', warna, a, b, c, pola: [7, 0, 0, 0], tx: .0785, ant: [.050, .052, -.092, .62], bendera: warna === 'Putih' ? c : a, berkas: 'gt3rs', lembar: 'balap', geo: [[.0785, .1282, -.0026], [.0795, .1282, -.0026]] });
// kelas Pemula: empat mobil jalan raya (tools/jalan.mjs), lima warna tiap mobil; nomor urutnya tersimpan di papan waktu
const PM = [
  ['civic', 'Civic', .0735, [['Putih', '#eef0f3', '#c8101c', '#15171c'], ['Merah', '#c40a14', '#101116', '#f4f5f7'], ['Biru', '#1560d4', '#0b0f18', '#f4f5f7'], ['Abu', '#5d646e', '#101116', '#ffb400']]],
  ['ft86', 'FT-86', .0752, [['Oranye', '#f05a00', '#101116', '#f4f5f7'], ['Putih', '#eef0f3', '#d8101c', '#15171c'], ['Biru', '#0c48c8', '#0b0f18', '#f4f5f7'], ['Merah', '#c40a14', '#101116', '#f4f5f7']]],
  ['supra', 'Supra', .0810, [['Merah', '#cc0a14', '#101116', '#f4f5f7'], ['Kuning', '#ffc800', '#101116', '#f4f5f7'], ['Putih', '#eef0f3', '#101116', '#d8101c'], ['Biru', '#0b43c6', '#0b0f18', '#f4f5f7']]],
  ['model3', 'Model 3', .0745, [['Putih', '#f0f2f5', '#15171c', '#d8101c'], ['Merah', '#b40c1a', '#101116', '#f4f5f7'], ['Biru', '#123fa6', '#0b0f18', '#f4f5f7'], ['Hitam', '#17191e', '#c9ced6', '#d8101c']]]];
const pm = (id, nama, tx, n) => ([warna, a, b, c]) => ({ id, nama, warna, a, b, c, pola: [8, [0, 1, 3, 5][n], 0, 0], tx, ant: [.046, .052, -.092, .62], bendera: /Putih|Hitam|Abu/.test(warna) ? /^#(1|f4)/.test(b) ? c : b : a, berkas: id, lembar: 'jalan', geo: [[tx, .1285, -.0007], [tx, .1285, -.0007]] });
export const CORAK = PEMULA ? PM.flatMap(([id, nama, tx, W], n) => [...W.map(pm(id, nama, tx, n)), surya(pm(id, nama, tx, n)(SP))]) : ASPAL ? [   // mobil touring: satu bodi (js/touring.js), empat tim; a cat dasar, b kedua, c aksen, pola [jenis, letak, miring, lebar]; tx = letak roda ke samping
  { id: 'lb', nama: 'Hijau', warna: 'Hijau', a: '#6fd012', b: '#0d0f12', c: '#f4f6f2', no: '10', pola: [0, .34, -.17, 1], t: '#0d0f12', tx: .0915, ant: [.050, .061, -.092, .62], roda: { velg: '#1b1c1f', bibir: '#6fd012', jari: 10, ganda: .0017, l0: .0007, l1: .0009, dalam: .0066, mur: '#c8ccd2', rem: '#ffd21f', logam: .55, kasar: .32 } },
  { id: 'lb', nama: 'Oranye', warna: 'Oranye', a: '#ff5a00', b: '#0b1a3c', c: '#f6f3ea', no: '21', pola: [1, .10, .95, 1], t: '#f6f3ea', tx: .0915, ant: [.050, .061, -.092, .62], roda: { velg: '#1b1c1f', bibir: '#ff5a00', jari: 10, ganda: .0017, l0: .0007, l1: .0009, dalam: .0066, mur: '#c8ccd2', rem: '#ffd21f', logam: .55, kasar: .32 } },
  { id: 'lb', nama: 'Putih', bendera: '#c8101c', warna: 'Putih', a: '#f1f2f4', b: '#c8101c', c: '#10141f', no: '8', pola: [0, .42, -.13, 1], t: '#10141f', tx: .0915, ant: [.050, .061, -.092, .62], roda: { velg: '#1b1c1f', bibir: '#c8101c', jari: 10, ganda: .0017, l0: .0007, l1: .0009, dalam: .0066, mur: '#c8ccd2', rem: '#c8101c', logam: .55, kasar: .32 } },
  { id: 'lb', nama: 'Biru', warna: 'Biru', a: '#0d3fd0', b: '#0a0d18', c: '#e6f000', no: '35', pola: [1, -.35, .80, 1], t: '#f2f4fa', tx: .0915, ant: [.050, .061, -.092, .62], roda: { velg: '#1b1c1f', bibir: '#e6f000', jari: 10, ganda: .0017, l0: .0007, l1: .0009, dalam: .0066, mur: '#c8ccd2', rem: '#e6f000', logam: .55, kasar: .32 } },
  // bodi bertekstur (assets/touring/<berkas>.bin + .webp, dibuat tools/bodi-tekstur.mjs), baru diunduh saat dipakai; geo = [samping, depan-belakang, turun] poros roda depan & belakang
  rs(AGERA[0]),
  { id: 'f1', nama: 'F1', warna: 'Biru', a: '#0a1450', b: '#ffc708', c: '#e01020', pola: [2, 0, 0, 0], tx: .07, ant: [.021, .038, -.056, .62], bendera: '#e01020', berkas: 'f1', lembar: 'f1', geo: [[.0705, .1546, .002], [.0674, .1546, .002]] },
  ...AGERA.slice(1).map(rs), ...AGERA.map(gt), ...HUAYRA.map(hr),
  surya({ id: 'lb', nama: SP[0], warna: SP[0], a: SP[1], b: SP[2], c: SP[3], no: '07', pola: [9, 0, 0, 0], t: '#0a2fa8', tx: .0915, ant: [.050, .061, -.092, .62], roda: { velg: '#1b1c1f', bibir: '#e2f200', jari: 10, ganda: .0017, l0: .0007, l1: .0009, dalam: .0066, mur: '#c8ccd2', rem: '#ffd21f', logam: .55, kasar: .32 } }), surya({ ...rs(SP), b: SP[2] }), surya(gt(SP)), surya(hr(SP)),
  surya({ id: 'f1', nama: 'F1', warna: SP[0], a: SP[1], b: SP[2], c: SP[3], pola: [2, 0, 0, 0], tx: .07, ant: [.021, .038, -.056, .62], berkas: 'f1', lembar: 'f1', geo: [[.0705, .1546, .002], [.0674, .1546, .002]] }),
  ...FGT.slice(0, 2).map(fg), ...RS3.slice(0, 2).map(rs3), ...FGT.slice(2).map(fg), surya(fg(SP)), ...RS3.slice(2).map(rs3), surya(rs3(SP))]   /* aturan papan dunia hanya menerima nomor < 32: tiap model punya wakil di bawah itu (nomorPapan) */ : [   // urutan jangan diubah: nomornya tersimpan di papan waktu
  { id: 'truk', nama: 'Surya Purnama', warna: 'Surya Purnama', surya: 1, bendera: '#ff5a12', a: '#e2f200', b: '#0a2fa8', c: '#ffffff', t: '#0a2fa8', ak: '#e2f200', velg: '#dcec00' },
  { id: 'truk', nama: 'Perak Malam', warna: 'Perak', bendera: '#e01a22', a: '#8f9299', b: '#0d0e11', c: '#e8eaee', t: '#d3121c', ak: '#9aa0a8' }, { id: 'truk', nama: 'Biru Samudra', warna: 'Biru', a: '#0f62e0', b: '#0b0f18', c: '#a9e4ff', t: '#ff6a13', ak: '#1f7bff' },
  { id: 'truk', nama: 'Oranye Bara', warna: 'Oranye', a: '#ff5a12', b: '#121214', c: '#ffd9a8', t: '#ff5a12', ak: '#ff7a1a' }, { id: 'truk', nama: 'Hijau Rimba', warna: 'Hijau', a: '#46b81c', b: '#0e1310', c: '#e4ffd2', t: '#2f9a10', ak: '#4fc21a' },
  ...WT.map(tanah('buggy', 'Buggy')), ...WT.map(tanah('monster', 'Monster')), surya(tanah('buggy', 'Buggy')(SP)), surya(tanah('monster', 'Monster')(SP))];
export const nomorPapan = i => i < 32 ? i : Math.max(0, CORAK.findIndex(k => k.id === CORAK[i]?.id));   // warna lain dari model yang sama bila nomornya di luar aturan papan dunia
export function corakBodi(k, W = 1024) {
  const H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), X = z => (z - ZB) / (ZA - ZB) * W, V = v => v * .84 * H, px = W / 1024; g.fillStyle = k.b; g.fillRect(0, 0, W, H);
  const cerm = f => { for (const s of [0, 1]) { g.save(); if (s) { g.translate(0, V(1)); g.scale(1, -1); } f(); g.restore(); } };
  const poli = (warna, ...p) => { g.fillStyle = warna; g.beginPath(); p.forEach(([z, v], i) => g[i ? 'lineTo' : 'moveTo'](X(z), V(v / 2))); g.closePath(); g.fill(); };
  const kilap = (z0, z1, a, b) => { const q = g.createLinearGradient(X(z0), 0, X(z1), 0); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  // berkas garis tipis yang merapat, ciri khas grafis truk ini
  const garis = (z0, v0, dz, dv, n, lz, lv, w = 2) => { g.strokeStyle = k.c; for (let i = 0; i < n; i++) { g.lineWidth = w * px * (1 - i / n * .6); const e = i * (1 + i * .05); g.beginPath(); g.moveTo(X(z0 + dz * e), V((v0 + dv * e) / 2)); g.lineTo(X(z0 + dz * e + lz), V((v0 + dv * e + lv) / 2)); g.stroke(); } };
  // corak matahari & bulan: dasar kuning neon, sapuan biru, bintang
  const bintang = (z, v, r, w) => { g.save(); g.translate(X(z), V(v / 2)); g.scale(1, .55); g.fillStyle = w; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, q = (i % 2 ? .42 : 1) * r * px; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.restore(); };
  const surya = () => {
    poli(k.a, [.22, 0], [-.22, 0], [-.22, 1], [.22, 1]);
    // spatbor depan & sisi: lidah biru melengkung bertepi putih
    const lidah = (w, d) => { g.fillStyle = w; g.beginPath(); g.moveTo(X(.22), V((.2 - d) / 2)); g.bezierCurveTo(X(.13), V((.24 - d) / 2), X(.09), V((.44 + d) / 2), X(.052 - d * .1), V((.40 + d) / 2)); g.bezierCurveTo(X(.066), V(.15), X(.05), V(.06), X(.03 - d * .1), V(0)); g.lineTo(X(.22), V(0)); g.fill(); g.beginPath(); g.moveTo(X(-.22), V(0)); g.lineTo(X(-.056 + d * .1), V(0)); g.bezierCurveTo(X(-.05 + d * .1), V(.09), X(-.085), V(.13 + d / 2), X(-.1), V(.2 + d / 2)); g.bezierCurveTo(X(-.13), V(.27 + d / 2), X(-.17), V(.22 + d / 2), X(-.22), V(.25 + d / 2)); g.fill(); };
    lidah('#fff', .05); lidah(k.b, 0); poli('#111216', [.22, 0], [-.22, 0], [-.22, .035], [.22, .035]);
    for (const [z, v, r] of [[.1, .3, 9], [.118, .2, 6], [.085, .14, 7], [-.12, .3, 10], [-.145, .4, 7], [-.165, .27, 9], [-.185, .4, 6], [-.105, .14, 6]]) bintang(z, v, r, k.a);
    poli(k.b, [-.09, .7], [-.21, .62], [-.21, 1], [-.17, 1], [-.14, .84]); poli('#fff', [-.078, .69], [-.09, .69], [-.142, .84], [-.17, 1], [-.158, 1], [-.13, .83]); for (const [z, v, r] of [[-.16, .72, 8], [-.18, .84, 10], [-.19, .7, 6]]) bintang(z, v, r, k.a);
  };
  cerm(() => {
    if (k.surya) surya(); else {
    // kap & spatbor depan: pecahan miring berbentuk V
    poli(kilap(.21, .07, k.a, k.a + 'aa'), [.212, .5], [.165, .46], [.115, .6], [.078, .56], [.078, .7], [.12, .8], [.15, 1], [.185, 1], [.17, .78], [.2, .66]); poli(k.b, [.178, .54], [.15, .56], [.125, .68], [.143, .74], [.16, .66]); poli(k.c, [.15, .52], [.138, .54], [.108, .7], [.126, .76], [.12, .69]);
    poli(kilap(.13, .075, k.a, k.c), [.128, 1], [.106, .8], [.09, .76], [.1, 1]); garis(.17, .68, -.004, .012, 7, -.018, .12, 1.6);
    poli(kilap(.2, .09, k.a, k.a + '88'), [.196, .27], [.15, .3], [.112, .2], [.094, .38], [.112, .45], [.17, .45]); poli(k.b, [.162, .35], [.128, .31], [.118, .37], [.14, .42]); poli(k.c, [.15, .33], [.126, .24], [.108, .40], [.119, .42], [.128, .3]); garis(.112, .06, -.0042, 0, 7, .012, .26);
    // pintu & sisi
    poli(kilap(.06, .02, k.c, k.a), [.062, 0], [.044, 0], [.03, .3], [.052, .42], [.066, .42], [.046, .28]); poli(k.a, [-.052, 0], [-.066, 0], [-.05, .15], [-.076, .34], [-.056, .36], [-.036, .14]); poli(kilap(-.02, -.09, k.a + '00', k.a), [-.02, .3], [-.05, .24], [-.088, .3], [-.088, .42], [-.05, .4]); poli(k.a + '99', [.088, 0], [.074, 0], [.078, .2], [.088, .22]); garis(.03, .02, -.006, 0, 9, .008, .07, 1.5);
    // spatbor belakang & atap
    poli(kilap(-.09, -.2, k.a, k.b), [-.092, .3], [-.13, .22], [-.2, .3], [-.205, .44], [-.15, .4], [-.1, .44]); poli(k.c, [-.1, .26], [-.108, .24], [-.128, .42], [-.112, .42]); garis(-.135, .1, -.0055, .006, 9, -.004, .3);
    poli(kilap(0, -.21, k.a, k.a + 'aa'), [.0, .665], [-.075, .665], [-.045, .82], [-.075, 1], [-.03, 1], [-.004, .86]); poli(k.a, [-.095, .67], [-.15, .6], [-.205, .6], [-.205, .74], [-.17, .86], [-.19, 1], [-.12, 1], [-.1, .84]); poli(k.c, [-.066, .67], [-.082, .67], [-.056, .82], [-.088, 1], [-.074, 1], [-.044, .82]); poli(k.b, [-.13, .7], [-.165, .67], [-.15, .82], [-.135, .84]); poli(k.c, [-.158, .64], [-.17, .64], [-.153, .8], [-.17, .94], [-.158, .94], [-.142, .8]); garis(-.086, .5, -.006, 0, 12, -.012, .17);
    }
    // kaca
    const ka = '#07090c', bk = '#3a3d43'; poli(bk, [.052, .468], [.012, .668], [-.074, .668], [-.09, .468]); poli(ka, [.044, .485], [.01, .65], [-.028, .65], [-.03, .485]); poli('#15181d', [-.034, .485], [-.032, .65], [-.07, .65], [-.082, .485]); g.strokeStyle = '#4b5058'; g.lineWidth = px; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(X(-.036 - i * .005), V(.245)); g.lineTo(X(-.036 - i * .005 + .002), V(.323)); g.stroke(); }
    poli(ka, [.0665, .705], [.0665, 1], [.004, 1], [.004, .705]); poli('#ffffff26', [.06, .73], [.012, .73], [.012, .755], [.06, .775]); poli('#d3121c', [-.079, .52], [-.0745, .52], [-.0735, .6], [-.078, .6]);
    g.strokeStyle = '#000a'; g.lineWidth = 2 * px; g.beginPath(); for (const z of [.056, -.074]) { g.moveTo(X(z), V(.01)); g.lineTo(X(z), V(.215)); } g.stroke();
  });
  const F = "'Arial Black','Roboto Condensed',Impact,sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  // sisi: skala tegak .6 mengimbangi bentangan tekstur; kiri dibalik penuh supaya terbaca di kedua sisi
  const sisi = (t, z, v, s, w, garisT, wg = '#fff') => { for (const e of [1, 0]) { g.save(); g.translate(X(z), V(e ? v : 1 - v)); g.scale(e ? -1 : 1, e ? -.6 : .6); g.font = `italic 900 ${s * px}px ${F}`; if (garisT) { g.lineWidth = garisT * px; g.strokeStyle = wg; g.strokeText(t, 0, 0); } g.fillStyle = w; g.fillText(t, 0, 0); g.restore(); } };
  if (k.surya) {
    sisi('07', .004, .118, 128, k.a, 15, k.b); sisi('PRECISION', -.082, .06, 20, '#fff');
    // kap: separuh matahari, separuh bulan
    g.save(); g.translate(X(.128), V(.5)); g.scale(1, .5); const r = 74 * px; g.save(); g.beginPath(); g.rect(-2 * r, -2 * r, 4 * r, 2 * r); g.clip(); g.fillStyle = '#ff7a00'; g.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * 6.2832, q = r * (1.24 + .2 * Math.sin(a * 12)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.fillStyle = '#ffd000'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#d23c00'; g.beginPath(); g.ellipse(r * .22, -r * .42, r * .17, r * .1, 0, 0, 7); g.fill(); g.lineWidth = 7 * px; g.strokeStyle = '#d23c00'; g.beginPath(); g.arc(r * .05, 0, r * .55, 3.3, 4.3); g.stroke(); g.restore();
    g.save(); g.beginPath(); g.rect(-2 * r, 0, 4 * r, 2 * r); g.clip(); g.fillStyle = k.b; g.beginPath(); g.arc(0, 0, r * 1.36, 0, 7); g.fill(); g.fillStyle = '#eef3ff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#b9c8ee'; for (const [x, y, q] of [[-.45, .4, .16], [.5, .55, .12], [-.05, .78, .1], [.72, .22, .08]]) { g.beginPath(); g.arc(x * r, y * r, q * r, 0, 7); g.fill(); } g.fillStyle = k.b; g.beginPath(); g.ellipse(r * .22, r * .42, r * .17, r * .06, 0, 0, 7); g.fill(); g.lineWidth = 7 * px; g.strokeStyle = k.b; g.beginPath(); g.arc(r * .05, 0, r * .55, 2, 2.95); g.stroke(); g.restore(); g.strokeStyle = '#101a4a'; g.lineWidth = 4 * px; g.beginPath(); g.arc(0, 0, r, 0, 7); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); g.restore();
    g.save(); g.translate(X(-.045), V(.5)); g.rotate(Math.PI / 2); g.scale(1, 1.9); g.font = `italic 900 ${80 * px}px ${F}`; g.lineWidth = 11 * px; g.strokeStyle = '#fff'; g.strokeText('07', 0, 0); g.fillStyle = k.b; g.fillText('07', 0, 0); g.restore();
  } else {
  sisi('PRECISION', -.008, .137, 60, k.t, 11); sisi('BRUSHLESS', -.026, .058, 35, '#fff', 5, k.b);
  g.save(); g.translate(X(.0), V(.5)); g.rotate(Math.PI / 2); g.scale(1, 1); g.font = `italic 900 ${14 * px}px ${F}`; g.fillStyle = '#fff'; g.fillText('PRECISION', 0, 6 * px); g.restore();
  }
  // sayap: terbaca dari belakang
  const y0 = .855 * H; g.fillStyle = '#141518'; g.fillRect(0, y0, W, H - y0); g.fillStyle = k.a; g.fillRect(W * .19, y0, W * .62, H); g.save(); g.translate(W / 2, .925 * H); g.scale(1, .55); g.font = `italic 900 ${76 * px}px ${F}`; g.lineWidth = 12 * px; g.strokeStyle = '#fff'; g.strokeText('PRECISION', 0, 0); g.fillStyle = k.t; g.fillText('PRECISION', 0, 0); g.restore();
  return c;
}
