// Pengemudi komputer: memakai fisika yang sama persis dengan pemain, hanya memegang "remote"-nya.
import { DRIFT } from './trek.js';
import { Halus } from './tombol.js';
import { garis as G, jalur as J, latDi, tanah } from './dunia.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export class Pilot {
  constructor(m, mahir, geser = 0, tangan = true) { this.m = m; this.mahir = mahir; this.geser = geser; this.i = 0; this.macet = 0; this.kuat = 1.4; this.redam = .2; this.tangan = DRIFT && tangan ? new Halus() : null; this.antre = []; this.cari(); }
  cari() { let b = 1e9; for (let i = 0; i < G.n; i++) { const d = (G.x[i] - this.m.p[0]) ** 2 + (G.z[i] - this.m.p[2]) ** 2; if (d < b) { b = d; this.i = i; } } }
  kemudi(dt, lain = []) {
    const m = this.m, p = m.p; let b = 1e9, bi = this.i;
    for (let q = -3; q < 12; q++) { const i = (this.i + q + G.n) % G.n, d = (G.x[i] - p[0]) ** 2 + (G.z[i] - p[2]) ** 2; if (d < b) { b = d; bi = i; } } this.i = bi;
    const v = Math.max(0, m.vf), look = Math.round(clamp(.9 + v * .26, 1.2, 5.5) / G.ds), t = (bi + look) % G.n, ty = Math.atan2(G.x[(t + 1) % G.n] - G.x[t], G.z[(t + 1) % G.n] - G.z[t]);
    let gs = this.geser; for (const o of lain) { if (o === m) continue; const dx = o.p[0] - p[0], dz = o.p[2] - p[2], f = dx * m.R[2] + dz * m.R[8], s = dx * m.R[0] + dz * m.R[6]; if (f > 0 && f < 1.8 && Math.abs(s) < .45 && o.vf < m.vf + .5) gs += s > 0 ? -.8 : .8; }
    this.gs = (this.gs || 0) + (gs - (this.gs || 0)) * Math.min(1, dt * 3);
    const x = G.x[t] + Math.cos(ty) * this.gs, z = G.z[t] - Math.sin(ty) * this.gs; let e = Math.atan2(x - p[0], z - p[2]) - m.yaw(); e = Math.atan2(Math.sin(e), Math.cos(e));
    if (DRIFT) return this.drift(dt, m, v, bi, x, z);
    m.belok = clamp(e * 2.1 - m.w[1] * .05, -1, 1); const ah = (bi + Math.round(v * .12 / G.ds) + 1) % G.n, vt = G.v[ah] * this.mahir, ev = vt - v;
    m.gas = ev > 0 ? clamp(vt / (m.setir.profil * 18.5) + ev * .22, 0, 1) : clamp(ev * .25, -1, 0); if (Math.abs(e) > .9) m.gas = Math.min(m.gas, .35);
    if (m.udara > .06) { const pitch = m.R[5]; m.gas = clamp(.35 - pitch * 2.2 + (m.w[0] * m.R[0] + m.w[2] * m.R[6]) * .25, -.6, 1); if (m.gas < 0 && m.esc !== 'rem') m.gas = 0; }
    this.pulih(dt, m, v);
  }
  // drift: arahkan LAJU mobil (bukan hidungnya) ke titik bidik; gas ditahan di tikungan supaya ban belakang tetap meluncur
  drift(dt, m, v, bi, x, z) {
    const sp = Math.hypot(m.v[0], m.v[2]), ar = sp > .8 ? Math.atan2(m.v[0], m.v[2]) : m.yaw(); let c = Math.atan2(x - m.p[0], z - m.p[2]) - ar; c = Math.atan2(Math.sin(c), Math.cos(c));
    m.belok = clamp(c * this.kuat - (m.w[1] - G.k[bi] * sp) * this.redam, -1, 1); const ah = (bi + Math.round(sp * .25 / G.ds) + 1) % G.n, ev = G.v[ah] * this.mahir - sp; m.gas = ev > -.35 ? clamp(.62 + ev * .5 + Math.abs(m.belok) * .5, .3, .95) : ev < -1.2 ? -.5 : 0;
    if (this.tangan) { // jari lawan sama seperti pemain: hanya kiri/kanan/gas/rem, dengan waktu reaksi
      const h = this.tangan, q = this.antre; q.push([m.belok, m.gas]); const [wb, wg] = q.length > 9 ? q.shift() : [0, 0], a = Math.abs(wb) < .12 ? 0 : wb > 0 ? +(wb > h.st - .05) : -(wb < h.st + .05); [m.belok, m.gas] = h.langkah(dt, a, wg < -.25 ? -1 : +(wg > .04 && wg > h.gas - .15), m.vf); }
    this.pulih(dt, m, sp);
  }
  pulih(dt, m, v) {
    const p = m.p; this.macet = Math.abs(v) < .6 ? this.macet + dt : 0;
    if (m.terbalik > .8) { m.tegakkan(); m.terbalik = 0; }
    if (this.macet > 2.6 || Math.abs(latDi(p[0], p[2])) > 7 || (DRIFT && Math.cos(m.yaw() - Math.atan2(G.x[(this.i + 1) % G.n] - G.x[this.i], G.z[(this.i + 1) % G.n] - G.z[this.i])) < -.5 && this.macet > .8)) { const i = this.i; m.taruh(G.x[i], G.z[i], Math.atan2(G.x[(i + 1) % G.n] - G.x[i], G.z[(i + 1) % G.n] - G.z[i])); this.macet = 0; }
  }
}
