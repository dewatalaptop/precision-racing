// Model mobil: stadium truck 4x4 skala 1/10, rancangan sendiri. Semua bagian dalam satu mesh bertulang (1 draw call per mobil).
import { Mesh, hex } from './bentuk.js';
import { SPEK as S } from './fisika.js';
// tulang: 0 sasis/bodi, 1-4 roda, 5-8 porok+gardan, 9-12 lengan, 13-16 tabung peredam, 17-20 per + batang
export const NT = 21;
const ST = [ // z, setengah lebar bawah, y bawah, lebar pinggang, y pinggang, lebar atap, y atap, y tengah
  [.236, .026, -.004, .027, .002, .02, .006, .008], [.226, .044, -.009, .045, .006, .034, .013, .016], [.2, .058, -.013, .06, .017, .045, .027, .031], [.16, .066, -.015, .069, .031, .05, .041, .046],
  [.11, .074, -.017, .078, .043, .057, .053, .058], [.066, .084, -.019, .087, .05, .064, .061, .066], [.05, .088, -.019, .09, .052, .067, .0635, .069], [-.002, .098, -.02, .097, .056, .061, .099, .1035], [-.04, .102, -.02, .099, .057, .062, .102, .1065],
  [-.078, .1, -.02, .098, .057, .06, .098, .1025], [-.118, .092, -.017, .093, .057, .06, .07, .0745], [-.16, .08, -.011, .085, .055, .058, .061, .065], [-.196, .071, -.003, .077, .052, .053, .056, .059], [-.206, .069, .001, .074, .05, .05, .053, .055]];
const ZA = .236, ZB = -.206;
const crv = (a, b, c, d, t) => { const m0 = (c - a) / 2, m1 = (d - b) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c + (t3 - t2) * m1; };
function penampang(z) { let i = 0; while (i < ST.length - 2 && ST[i + 1][0] > z) i++; const b = ST[i], c = ST[i + 1], a = ST[Math.max(0, i - 1)], d = ST[Math.min(ST.length - 1, i + 2)], t = Math.max(0, Math.min(1, (z - b[0]) / (c[0] - b[0]))); return b.map((_, k) => { const lin = b[k] + (c[k] - b[k]) * t; return k ? lin * .45 + crv(a[k], b[k], c[k], d[k], t) * .55 : z; }); }
const PV = [0, .22, .42, .47, .66, .72, 1];           // parameter v tetap: bawah, tengah sisi, pinggang, bahu, tepi atap, atap, tengah
export function kulit(u, v) {                           // u 0 (belakang)..1 (depan), v 0 (kiri bawah)...5 (tengah)..1 (kanan bawah)
  const z = ZB + (ZA - ZB) * u, s = v <= .5 ? 1 : -1, w = Math.min(1, (v <= .5 ? v : 1 - v) * 2), q = penampang(z);
  const A = [[q[1], q[2]], [Math.max(q[1], q[3]) * 1.02, q[2] + (q[4] - q[2]) * .5], [q[3], q[4]], [q[3] * .965, q[4] + (q[6] - q[4]) * .1], [q[5] * 1.02, q[6] - (q[6] - q[4]) * .08], [q[5] * .93, q[6] + (q[7] - q[6]) * .35], [0, q[7]]];
  let i = 0; while (i < 5 && PV[i + 1] < w) i++; const t = (w - PV[i]) / (PV[i + 1] - PV[i]); return [s * (A[i][0] + (A[i + 1][0] - A[i][0]) * t), A[i][1] + (A[i + 1][1] - A[i][1]) * t + (i === 5 ? (q[7] - A[5][1]) * (Math.sin(t * Math.PI / 2) - t) : 0), z];
}
const HITAM = hex('#17181a'), KARET = hex('#1d1c1b'), LOGAM = hex('#c9ccd0'), PER = hex('#d8dade');
export function modelMobil(aksen = '#1f6fff', lod = 0, aksenB = '#17181a') {
  const M = new Mesh(); M.lod = lod; const AK = hex(aksen);
  // --- bodi lexan
  M.set({ bone: 0, kind: 1, rough: .12, metal: 0, col: [1, 1, 1] }); { const vs = []; for (let k = 0; k < 6; k++) { const n = [2, 2, 1, 3, 1, 4][k]; for (let j = 0; j < n; j++) vs.push(PV[k] + (PV[k + 1] - PV[k]) * j / n); } vs.push(1); const full = [...vs.map(q => q / 2), ...vs.slice(0, -1).reverse().map(q => 1 - q / 2)]; M.grid(40, full.length - 1, (u, w) => { const t = w * (full.length - 1), i = Math.min(full.length - 2, Math.floor(t)); return kulit(u, full[i] + (full[i + 1] - full[i]) * (t - i)); });
    const nn = 41 * full.length, st = M.nv - nn; for (let j = 0; j < full.length; j++) for (let i = 0; i <= 40; i++) { const o = (st + j * 41 + i) * 2; M.t[o + 1] = full[j] * .84; } }  // uv.y bodi memakai 0...84 tekstur
  M.set({ kind: 0, col: HITAM, rough: .3 }); M.grid(8, 4, (u, w) => { const x = (u - .5) * .042, z = .112 - w * .034, e = Math.sin(u * Math.PI); return [x, .0535 + (.112 - z) * .27 + Math.pow(e, .35) * .011 * (.55 + .45 * w), z]; });
  // tutup belakang & hidung
  M.set({ kind: 0, col: hex(aksenB), rough: .2 }); for (const u of [0, 1]) { const o = M.nv; for (let j = 0; j <= 16; j++) M.v(kulit(u, j / 16), [0, .1, u ? 1 : -1]); for (let j = 1; j < 16; j++) M.i.push(o, o + j, o + j + 1); }
  // sayap belakang
  M.set({ kind: 1, rough: .16, col: [1, 1, 1] }); const wz = -.232, wy = .098; { const f0 = M.nv; M.grid(6, 5, (u, w) => { const x = .105 - .21 * u, t = w; return [x, wy + .021 * t * t + .004 * Math.sin(u * Math.PI), wz + .04 - .078 * t]; }); for (let i = f0; i < M.nv; i++) { M.t[i * 2 + 1] = .86 + M.t[i * 2 + 1] * .13; } }
  M.set({ kind: 0, col: HITAM, rough: .3 }); for (const s of [1, -1]) { M.col = hex(aksenB); M.box([s * .1055, wy + .006, wz], [.0025, .042, .088]); M.col = HITAM; M.X = p => [p[0], p[1], p[2]]; M.cyl([s * .032, .05, -.178], [s * .036, wy + .004, wz + .012], .004, .0035, 6); M.X = null; }
  // --- sasis
  M.set({ rough: .55, col: HITAM }); M.box([0, -.03, 0], [.1, .006, .33]); M.box([.052, -.02, 0], [.006, .022, .25]); M.box([-.052, -.02, 0], [.006, .022, .25]);
  M.grid(6, 6, (u, w) => { const a = (u - .5) * 1.1; return [Math.sin(a) * .085 * (1 - w * .15), -.031 + w * w * .034, .165 + Math.cos(a) * .046 + w * .02]; }); // bemper depan
  M.box([0, -.012, -.218], [.12, .014, .012]); M.box([0, -.02, -.196], [.05, .02, .04]);
  for (const s of [1, -1]) { M.cyl([s * .055, -.024, .075], [s * .098, -.022, .055], .0045, .0045, 6); M.cyl([s * .098, -.022, .055], [s * .098, -.022, -.05], .0045, .0045, 6); M.cyl([s * .098, -.022, -.05], [s * .055, -.024, -.07], .0045, .0045, 6); }
  M.set({ col: hex('#22252b') }); M.box([.026, -.008, -.005], [.045, .036, .15]);      // baterai
  M.set({ col: AK, rough: .28, metal: .85 }); M.cyl([-.03, -.004, -.1], [-.03, -.004, -.035], .018, .018, 12); for (let i = 0; i < 6; i++) M.cyl([-.03, -.004, -.092 + i * .0095], [-.03, -.004, -.088 + i * .0095], .0195, .0195, 12);
  M.set({ col: hex('#2a2d33'), rough: .5, metal: 0 }); M.box([-.03, -.012, .04], [.034, .028, .045]);
  for (const s of [1, -1]) { M.box([0, -.012, s * S.tz], [.056, .036, .062], .7, .8); M.box([0, s > 0 ? .008 : .02, s * (S.tz + .008)], [.086, s > 0 ? .044 : .05, .006], 1.18); }   // gardan & menara peredam
  // --- roda
  for (let w = 0; w < 4; w++) roda(M, 1 + w, w % 2 ? -1 : 1, AK);
  // --- porok roda + gardan
  for (let w = 0; w < 4; w++) { const s = w % 2 ? -1 : 1; M.set({ bone: 5 + w, kind: 0, col: HITAM, rough: .5, metal: 0 }); M.box([-s * .026, 0, 0], [.012, .036, .02]); M.box([-s * .034, .012, 0], [.014, .008, .012]); M.set({ col: LOGAM, metal: .9, rough: .35 }); M.cyl([-s * .034, 0, 0], [-s * .012, 0, 0], .006, .006, 8); }
  // --- lengan: +z lokal dari engsel dalam ke porok
  for (let w = 0; w < 4; w++) { M.set({ bone: 9 + w, col: HITAM, rough: .55, metal: 0 }); const L = .075; for (const k of [1, -1]) { M.X = null; M.cyl([k * .021, 0, 0], [k * .009, .001, L], .0055, .0042, 6); } M.box([0, 0, L * .35], [.03, .005, .007]); M.box([0, 0, L * .68], [.022, .006, .012]); M.box([0, 0, L], [.022, .01, .008]); M.set({ col: hex('#3c3f45'), metal: .6, rough: .4 }); M.cyl([0, .014, -.012], [0, .014, L + .006], .0042, .0042, 8); M.set({ col: HITAM, metal: 0, rough: .4 }); M.cyl([0, .014, -.012], [0, .014, .004], .0075, .007, 8); M.cyl([0, .014, L - .008], [0, .014, L + .006], .007, .0075, 8); }
  // --- peredam: +z lokal dari atas ke bawah
  for (let w = 0; w < 4; w++) { M.set({ bone: 13 + w, col: hex('#3a3e46'), metal: .75, rough: .3 }); M.cyl([0, 0, -.004], [0, 0, .044], .0068, .0068, 10); M.set({ col: AK }); M.cyl([0, 0, -.006], [0, 0, .004], .0082, .0082, 10); M.cyl([0, 0, .012], [0, 0, .017], .0094, .0094, 10); M.cyl([0, 0, .04], [0, 0, .046], .0078, .0078, 10);
    M.set({ bone: 17 + w, col: PER, metal: .9, rough: .25 }); const n = lod ? 4 : 6, sg = lod ? 4 : 9; M.grid(n * sg, lod ? 3 : 5, (u, v) => { const a = u * n * 6.2831853, b = v * 6.2831853, r = .0102 + Math.cos(b) * .0011; return [Math.cos(a) * r, Math.sin(a) * r, u + Math.sin(b) * .016]; }); M.set({ col: hex('#e8eaee') }); M.cyl([0, 0, .4], [0, 0, 1.02], .0024, .0024, 6, false); M.set({ col: HITAM, metal: 0 }); M.cyl([0, 0, .98], [0, 0, 1.05], .0105, .0095, 10); }
  return M.data();
}
function roda(M, bone, s, AK) {
  const R = S.r, W = .029; M.set({ bone, kind: 2, col: KARET, rough: .92, metal: 0 });
  const pr = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, c = Math.cos(a), sn = Math.sin(a); pr.push([Math.sign(c) * Math.pow(Math.abs(c), .62) * W, .037 + Math.pow(sn, .5) * (R - .0042 - .037)]); }
  M.lathe(M.lod ? pr.filter((_, i) => i % 2 === 0) : pr, M.lod ? 16 : 30);
  // tapak: blok berselang membentuk arah panah
  const blk = (x, th, wx, wt, h, sk) => { const r0 = R - .0062 - Math.abs(x) ** 2 * 3.2, r1 = r0 + h, o = []; for (const [r, k] of [[r0, 1.1], [r1, .86]]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + i * wx * k, T = th + (j * wt * k + X * s * sk) / R; o.push([X, Math.cos(T) * r, Math.sin(T) * r]); } M.quad(o[4], o[5], o[6], o[7]); for (let k = 0; k < 4; k++) M.quad(o[k], o[(k + 1) % 4], o[4 + (k + 1) % 4], o[4 + k]); };
  M.col = hex('#242322'); const n = M.lod ? 10 : 20; for (let i = 0; i < n; i++) { const t = i / n * 6.2831853, h = Math.PI / n; blk(0, t, .0042, .0044, .0062, 0); blk(.0118, t + h, .0052, .0036, .0062, .5); blk(-.0118, t + h, .0052, .0036, .0062, -.5); blk(.0236, t, .0045, .0042, .0068, .2); blk(-.0236, t, .0045, .0042, .0068, -.2); }
  // velg
  M.set({ kind: 0, col: hex('#101113'), rough: .28 }); M.lathe([[s * .0285, .0385], [s * .0305, .037], [s * .029, .0345], [s * .012, .033], [s * .008, .03]], 26); M.lathe([[-s * .026, .037], [-s * .024, .032], [s * .006, .031]], 20);
  M.lathe([[s * .009, .031], [s * .0085, .0]], 20);
  M.set({ col: hex('#d6d8dc'), rough: .2, metal: .85 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2831853, c = Math.cos(a), q = Math.sin(a); M.X = p => [p[0], p[1] * c - p[2] * q, p[1] * q + p[2] * c]; const o = [[s * .024, .006, -.0055], [s * .0245, .0345, -.0036], [s * .0245, .0345, .0036], [s * .024, .006, .0055]], b = o.map(p => [s * .01, p[1], p[2] * 1.5]); M.quad(...o); for (let k = 0; k < 4; k++) M.quad(o[k], o[(k + 1) % 4], b[(k + 1) % 4], b[k]); M.X = null; }
  M.lathe([[s * .0288, .0352], [s * .0296, .0338], [s * .026, .0335]], 26); M.set({ col: AK, metal: .9, rough: .25 }); M.cyl([s * .015, 0, 0], [s * .0315, 0, 0], .0062, .0056, 6); M.set({ col: LOGAM }); M.cyl([s * .0315, 0, 0], [s * .0335, 0, 0], .0028, .0028, 6);
}
// ---- corak bodi digambar di kanvas: x = u (kiri belakang, kanan depan), y = v
export const CORAK = [
  { nama: 'Oranye Bara', a: '#ff5a12', b: '#17181c', c: '#ffd21f', no: '07', ak: '#1f7bff' }, { nama: 'Biru Samudra', a: '#0b62e6', b: '#0d1220', c: '#7fe3ff', no: '21', ak: '#ff7a1a' },
  { nama: 'Hijau Rimba', a: '#4fc21a', b: '#14181a', c: '#f4f7e8', no: '34', ak: '#e0332b' }, { nama: 'Merah Laterit', a: '#d5131f', b: '#f2f2ef', c: '#1a1a1d', no: '55', ak: '#d9a514' }];
export function corakBodi(k, W = 1024) {
  const H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), X = z => (z - ZB) / (ZA - ZB) * W, V = v => v * .84 * H, px = W / 1024; g.fillStyle = k.a; g.fillRect(0, 0, W, H);
  const cerm = f => { for (const s of [0, 1]) { g.save(); if (s) { g.translate(0, V(1)); g.scale(1, -1); } f(s); g.restore(); } };
  const poli = (warna, ...p) => { g.fillStyle = warna; g.beginPath(); p.forEach(([z, v], i) => g[i ? 'lineTo' : 'moveTo'](X(z), V(v / 2))); g.closePath(); g.fill(); };
  cerm(() => { // simetris kiri-kanan
    const gr = g.createLinearGradient(X(-.21), 0, X(.02), 0); gr.addColorStop(0, k.b + '00'); gr.addColorStop(.3, k.b + '00'); gr.addColorStop(.31, k.b); gr.addColorStop(.72, k.b); gr.addColorStop(1, k.b + '00'); g.fillStyle = gr; g.fillRect(0, 0, W, V(.5));
    poli(k.b, [.24, 0], [.03, 0], [.09, .2], [.24, .3]); poli(k.c, [.03, 0], [.018, 0], [.082, .21], [.24, .325], [.24, .3], [.09, .2]);
    poli(k.b, [-.21, 0], [.03, 0], [-.02, .13], [-.21, .2]);
    poli(k.c, [-.21, .44], [-.02, .36], [.13, .435], [-.02, .385], [-.21, .475]);
    poli(k.b, [.24, .84], [.15, .86], [.062, .8], [.062, 1], [.24, 1]); poli(k.c, [.24, .81], [.15, .83], [.062, .765], [.062, .785], [.15, .85], [.24, .835]);
    poli(k.b, [-.005, .82], [-.08, .84], [-.08, 1], [-.005, 1]);
    g.globalAlpha = .5; for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? k.b : k.c; const z = -.02 + i * .0052, v = .08 + (i * 37 % 100) / 100 * .28; g.fillRect(X(z), V(v / 2), (4 + i % 5 * 3) * px, 3 * px); } g.globalAlpha = 1;
    // kaca: samping, depan, belakang
    const ka = '#0a0d12'; const kl = (...p) => { poli(ka, ...p); }; kl([.03, .49], [-.004, .665], [-.072, .665], [-.092, .49]); poli(k.a, [-.034, .47], [-.04, .47], [-.04, .69], [-.034, .69]);
    kl([.048, .73], [.046, 1], [.0, 1], [.0, .73]); kl([-.083, .74], [-.083, 1], [-.113, 1], [-.113, .74]);
    poli('#f6f8fb', [.222, .3], [.2, .36], [.196, .455], [.214, .43]); poli('#ff2a20', [-.206, .28], [-.196, .28], [-.196, .44], [-.206, .44]);
    g.strokeStyle = '#0006'; g.lineWidth = 2 * px; g.beginPath(); for (const z of [.058, -.1]) { g.moveTo(X(z), V(.04)); g.lineTo(X(z), V(.235)); } g.moveTo(X(.17), V(.24)); g.lineTo(X(.06), V(.24)); g.stroke();
  });
  const F = "'Arial Black','Roboto Condensed',Impact,sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  // sisi kiri (v kecil): atas = v membesar -> kanvas y ke bawah, jadi dibalik penuh; sisi kanan sebaliknya
  const sisi = (t, z, v, s, w, l) => { g.save(); g.translate(X(z), V(v)); g.scale(-1, -1); g.scale(1, 1); g.font = `italic 900 ${s * px}px ${F}`; if (l) { g.lineWidth = l * px; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.strokeText(t, 0, 0); } g.fillStyle = w; g.fillText(t, 0, 0); g.restore(); g.save(); g.translate(X(z), V(1 - v)); g.font = `italic 900 ${s * px}px ${F}`; if (l) { g.lineWidth = l * px; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.strokeText(t, 0, 0); } g.fillStyle = w; g.fillText(t, 0, 0); g.restore(); };
  sisi(k.no, -.052, .125, 62, k.b, 9); sisi('LATERIT', -.152, .09, 27, k.c === '#1a1a1d' ? k.a : k.c); sisi('4×4', .135, .055, 24, k.c === '#1a1a1d' ? k.a : k.c);
  const atas = (t, z, s, w, l) => { g.save(); g.translate(X(z), V(.5)); g.rotate(Math.PI / 2); g.scale(1, .55); g.font = `italic 900 ${s * px}px ${F}`; if (l) { g.lineWidth = l * px; g.strokeStyle = k.a; g.lineJoin = 'round'; g.strokeText(t, 0, 0); } g.fillStyle = w; g.fillText(t, 0, 0); g.restore(); };
  atas(k.no, -.042, 74, '#fff', 8); atas('LATERIT', .12, 23, '#fff');
  // sayap
  const y0 = .855 * H; g.fillStyle = k.b; g.fillRect(0, y0, W, H - y0); g.fillStyle = k.a; g.fillRect(0, y0, W * .16, H); g.fillRect(W * .84, y0, W * .16, H); g.save(); g.translate(W / 2, .925 * H); g.scale(1, .82); g.font = `italic 900 ${54 * px}px ${F}`; g.fillStyle = k.c; g.fillText('LATERIT RACING', 0, 0); g.restore();
  return c;
}
