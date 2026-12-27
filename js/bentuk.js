// Pembangun mesh. Satu format vertex untuk semua benda: posisi, normal, uv, warna, (kasar, logam, tulang, jenis)
export const VSIZE = 28;
export class Mesh {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.m = []; this.i = []; this.col = [1, 1, 1]; this.rough = .6; this.metal = 0; this.bone = 0; this.kind = 0; this.X = null; }
  set(o) { Object.assign(this, o); return this; }
  get nv() { return this.p.length / 3; }
  v(p, n, u = 0, w = 0, c = this.col) { const X = this.X; if (X) { p = X(p); const a = X([0, 0, 0]), b = X(n); n = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; } const l = Math.hypot(...n) || 1; this.p.push(...p); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.t.push(u, w); this.c.push(c[0], c[1], c[2]); this.m.push(this.rough, this.metal, this.bone, this.kind); return this.nv - 1; }
  // permukaan parametrik nu x nv, normal dari beda hingga
  grid(nu, nv, f, col) {
    const b = this.nv, e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, w = j / nv, p = f(u, w), a = f(Math.min(1, u + e), w), a0 = f(Math.max(0, u - e), w), c = f(u, Math.min(1, w + e)), c0 = f(u, Math.max(0, w - e)); const x = a.map((q, k) => q - a0[k]), y = c.map((q, k) => q - c0[k]); let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; if (Math.hypot(...n) < 1e-14) n = this.nd || [0, 1, 0]; this.v(p, n, u, w, col ? col(u, w) : this.col); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = b + j * (nu + 1) + i; this.i.push(o, o + 1, o + nu + 2, o, o + nu + 2, o + nu + 1); } return this;
  }
  quad(a, b, c, d, uv = [0, 0, 1, 1]) { const x = b.map((q, k) => q - a[k]), y = d.map((q, k) => q - a[k]), n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], o = this.v(a, n, uv[0], uv[1]); this.v(b, n, uv[2], uv[1]); this.v(c, n, uv[2], uv[3]); this.v(d, n, uv[0], uv[3]); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this; }
  // kotak 8 sudut: pusat, ukuran, opsi puntir lewat X
  box(c, s, tp = 1, tz = 1) { const [x, y, z] = c, [a, b, d] = s.map(q => q / 2), P = (i, j, k) => [x + a * i * (j > 0 ? tp : 1), y + b * j, z + d * k * (j > 0 ? tz : 1)]; const q = (...l) => this.quad(...l.map(e => P(...e))); q([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]); q([1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]); q([1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]); q([-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]); q([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]); q([-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]); return this; }
  // tabung/kerucut p0->p1
  cyl(p0, p1, r0, r1 = r0, seg = 8, cap = true, col) {
    if (this.lod) { seg = Math.max(4, seg >> 1); cap = cap && r0 > .01; }
    const d = p1.map((q, k) => q - p0[k]), l = Math.hypot(...d), f = d.map(q => q / l), h = Math.abs(f[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let a = [h[1] * f[2] - h[2] * f[1], h[2] * f[0] - h[0] * f[2], h[0] * f[1] - h[1] * f[0]]; const al = Math.hypot(...a); a = a.map(q => q / al); const b = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]];
    const P = (t, r, th) => p0.map((q, k) => q + d[k] * t + (a[k] * Math.cos(th) + b[k] * Math.sin(th)) * r), o = this.nv;
    for (let i = 0; i <= seg; i++) { const th = i / seg * 6.2831853, n = a.map((q, k) => q * Math.cos(th) + b[k] * Math.sin(th)); this.v(P(0, r0, th), n, i / seg, 0); this.v(P(1, r1, th), n, i / seg, 1); if (i < seg) { const q = o + i * 2; this.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } }
    if (cap) for (const [t, r, s] of [[0, r0, -1], [1, r1, 1]]) if (r > 1e-5) { const c = this.v(P(t, 0, 0), f.map(q => q * s)); for (let i = 0; i <= seg; i++) { this.v(P(t, r, i / seg * 6.2831853), f.map(q => q * s)); if (i) this.i.push(c, c + i, c + i + 1); } }
    return this;
  }
  // bidang putar mengelilingi sumbu X: prof = [[x, r], ...]
  lathe(prof, seg, ax = 0) { if (this.lod) seg = Math.min(seg, 14); const n = prof.length - 1; return this.grid(seg, n * 1, (u, w) => { const t = w * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, x = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * f, r = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * f, th = u * 6.2831853; return ax ? [Math.cos(th) * r, x, Math.sin(th) * r] : [x, Math.cos(th) * r, Math.sin(th) * r]; }); }
  data() {
    const n = this.nv, buf = new ArrayBuffer(n * VSIZE), f = new Float32Array(buf), b8 = new Int8Array(buf), u8 = new Uint8Array(buf), u16 = new Uint16Array(buf);
    for (let i = 0; i < n; i++) { const o = i * VSIZE; f[o / 4] = this.p[i * 3]; f[o / 4 + 1] = this.p[i * 3 + 1]; f[o / 4 + 2] = this.p[i * 3 + 2]; for (let k = 0; k < 3; k++) b8[o + 12 + k] = Math.round(this.n[i * 3 + k] * 127); u16[o / 2 + 8] = Math.max(0, Math.min(1, this.t[i * 2])) * 65535; u16[o / 2 + 9] = Math.max(0, Math.min(1, this.t[i * 2 + 1])) * 65535; for (let k = 0; k < 3; k++) u8[o + 20 + k] = Math.max(0, Math.min(1, this.c[i * 3 + k])) * 255; const m = this.m; u8[o + 23] = m[i * 4] * 255; u8[o + 24] = m[i * 4 + 1] * 255; u8[o + 25] = m[i * 4 + 2]; u8[o + 26] = m[i * 4 + 3]; }
    return { v: buf, i: n < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), n: this.i.length, nv: n };
  }
}
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
