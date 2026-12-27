// Fisika mobil RC skala 1/10 penggerak 4 roda: suspensi per roda, slip ban, motor brushless, torsi reaksi di udara.
import { tanah, permukaan, benda, latDi, PAGAR } from './dunia.js';
import { T as TR, DRIFT } from './trek.js';
export const DT = 1 / 480;
// Ukuran mengikuti kelas stadium truck 4x4 1/10: panjang ±48 cm, lebar 33 cm, jarak sumbu 29,5 cm, 2,32 kg, ban Ø114 mm
export const SPEK = DRIFT ? { m: 1.5, I: [.011, .015, .0045], tx: .084, tz: .1285, r: .031, yTop: .016, Lmax: .024, k: 900, cb: 14, cr: 20, Iw: .000022, Id: .00006, kunci: 1.0, vmax: 9, P: 150, F: 17, y0: .037, stab: 320 }   // mobil drift 1/10: penggerak belakang, ban plastik licin, sudut belok besar
  : { y0: .068, stab: 55, m: 2.32, I: [.05, .055, .03], tx: .134, tz: .1475, r: .057, yTop: .022, Lmax: .062, k: 175, cb: 10, cr: 14, Iw: .00018, Id: .0002, kunci: .52, vmax: 18.5, P: 760, F: 46 };
const G = 9.81, ORI = [[1, 1], [-1, 1], [1, -1], [-1, -1]];   // +x = kiri, +z = depan
const LAMBUNG = DRIFT ? [[.075, -.028, .19], [-.075, -.028, .19], [.075, -.028, -.19], [-.075, -.028, -.19], [0, -.02, .21], [.06, .085, .02], [-.06, .085, .02], [.06, .085, -.07], [-.06, .085, -.07], [.08, .06, -.2], [-.08, .06, -.2], [.095, .02, 0], [-.095, .02, 0], [0, -.02, -.21]] : [[.06, -.022, .2], [-.06, -.022, .2], [.07, -.033, -.18], [-.07, -.033, -.18], [0, .0, .232], [.055, .1, -.02], [-.055, .1, -.02], [.055, .1, -.07], [-.055, .1, -.07], [.088, .1, -.235], [-.088, .1, -.235], [.1, .02, 0], [-.1, .02, 0], [0, -.013, -.256]];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export class Mobil {
  constructor() {
    this.p = [0, 1, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.R = new Float64Array(9);
    this.roda = ORI.map(([sx, sz]) => ({ sx, sz, om: 0, a: 0, L: .04, pL: .04, kontak: false, slip: 0, N: 0, st: 0, cx: 0, cy: 0, cz: 0, surf: 0 }));
    this.gas = 0; this.belok = 0; this.servo = 0; this.setir = { sudut: SPEK.kunci, tsm: .5, terbang: .76, gigit: DRIFT ? [.58, .735] : [1, 1.05], redam: 1.2, samping: DRIFT ? .87 : 1, profil: 1, drag: DRIFT ? .025 : .06, batas: .81, jaga: 5.6, selip: [.47, 4.46] };
    this.esc = 'netral'; this.udara = 0; this.bentur = 0; this.mendarat = 0; this.energi = 0; this.beban = 0; this.vf = 0; this.F = [0, 0, 0]; this.T = [0, 0, 0]; this.daya = 1; this.air = 1;
  }
  taruh(x, z, yaw) { this.p = [x, tanah(x, z) + SPEK.y0, z]; this.q = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; for (const r of this.roda) { r.om = 0; r.L = r.pL = DRIFT ? .02 : .03; } this.udara = 0; this.servo = 0; this.rot(); }
  rot() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); }
  yaw() { return Math.atan2(this.R[2], this.R[8]); }
  gaya(fx, fy, fz, rx, ry, rz) { const F = this.F, T = this.T; F[0] += fx; F[1] += fy; F[2] += fz; T[0] += ry * fz - rz * fy; T[1] += rz * fx - rx * fz; T[2] += rx * fy - ry * fx; }
  // sentuhan titik lawan tanah (bodi, atau ban saat mobil miring/terbalik)
  titik(rx, ry, rz, rad, mu, kk) {
    const p = this.p, x = p[0] + rx, y = p[1] + ry, z = p[2] + rz, h = tanah(x, z), d = h - (y - rad); if (d <= 0) return 0;
    const e = .04, nx0 = tanah(x - e, z) - tanah(x + e, z), nz0 = tanah(x, z - e) - tanah(x, z + e), l = 1 / Math.hypot(nx0, 2 * e, nz0), nx = nx0 * l, ny = 2 * e * l, nz = nz0 * l;
    const w = this.w, v = this.v; ry -= rad; const vx = v[0] + w[1] * rz - w[2] * ry, vy = v[1] + w[2] * rx - w[0] * rz, vz = v[2] + w[0] * ry - w[1] * rx, vn = vx * nx + vy * ny + vz * nz;
    const f = Math.max(0, Math.min(d, .05) * ny * kk - vn * (vn < 0 ? 26 : 9)); if (!f) return 0;
    const tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz, vt = Math.hypot(tx, ty, tz), ft = Math.min(mu * f, vt * 30) / (vt + 1e-6);
    this.gaya(nx * f - tx * ft, ny * f - ty * ft, nz * f - tz * ft, rx, ry, rz); if (vn < -.7) this.bentur = Math.max(this.bentur, -vn); return f;
  }
  langkah() {
    const R = this.R, S = SPEK, p = this.p, v = this.v, w = this.w, F = this.F, T = this.T, dt = DT;
    F[0] = F[2] = T[0] = T[1] = T[2] = 0; F[1] = -S.m * G;
    const ux = R[1], uy = R[4], uz = R[7], fx = R[2], fy = R[5], fz = R[8], lx = R[0], ly = R[3], lz = R[6];
    const vf = this.vf = v[0] * fx + v[1] * fy + v[2] * fz, yr = w[0] * ux + w[1] * uy + w[2] * uz;
    // servo berkecepatan terbatas + bantuan stabilitas (giro)
    let cmd = this.belok; const nK = this.nK || 0;
    if (nK > 1 && vf > 1.2) { const ingin = clamp(cmd * S.kunci * vf / (2 * S.tz), -(TR.lat || 9.5) / vf * 1.05, (TR.lat || 9.5) / vf * 1.05); cmd = clamp(cmd + clamp((ingin - yr) * .13, -.8, .8) * this.setir.tsm * Math.min(1, vf / 4), -1, 1); }
    this.servo += clamp(cmd - this.servo, -9 * dt, 9 * dt); const st = this.servo * this.setir.sudut;
    // ESC: dorong pelatuk = rem dulu; lepas ke netral, lalu dorong lagi = mundur
    let g = this.gas; if (Math.abs(g) < .04) g = 0;
    if (g > 0) this.esc = 'maju'; else if (g === 0) { if (this.esc === 'rem' && Math.abs(vf) < 1.2) this.esc = 'siapMundur'; else if (this.esc === 'mundur') this.esc = 'siapMundur'; }
    else if (this.esc === 'siapMundur' || this.esc === 'mundur') this.esc = 'mundur'; else { this.esc = 'rem'; if (this.setir.mundurOto && Math.abs(vf) < .35) { if ((this.tahan = (this.tahan || 0) + dt) > .3) { this.esc = 'mundur'; this.tahan = 0; } } else this.tahan = 0; }
    let rata = 0; for (const r of this.roda) rata += DRIFT ? (r.sz < 0 ? r.om * .5 : 0) : r.om * .25;
    const vm = S.vmax * this.setir.profil * this.daya * (this.setir.sel || 1), oMax = vm / S.r; let Td = 0, Tb = 0;
    const lim = Math.min(S.F * (.55 + .45 * this.setir.profil), S.P * (this.setir.sel || 1) ** 1.6 / Math.max(3, Math.abs(rata) * S.r)) * S.r;
    // gas menentukan seberapa jauh putaran ban belakang mendahului laju mobil; lebih liar saat setir dibelokkan atau mobil sudah menyamping
    const oGas = DRIFT ? Math.min(g * oMax, (Math.hypot(v[0], v[2]) + g * (this.setir.selip[0] + this.setir.selip[1] * clamp((Math.hypot(v[0], v[2]) - 1.2) / 2, 0, 1) * Math.max(Math.abs(this.servo), Math.min(1, Math.abs(this.geserB || 0) * 1.5)))) / S.r) : g * oMax;
    if (g > 0) Td = clamp((oGas - rata) * .05, -.05, lim * Math.min(1, g * 1.6));
    else if (this.esc === 'mundur') Td = clamp((g * oMax * .45 - rata) * .03, -lim * .6, .05);
    else if (g < 0) Tb = -g * 1.55; else Tb = this.setir.drag;
    this.beban = Math.abs(Td) / (S.F * S.r); this.energi += Math.abs(Td * rata) * dt * 1.25 + dt * 3;
    let nk = 0;
    for (let i = 0; i < 4; i++) {
      const r = this.roda[i], mx = r.sx * S.tx, mz = r.sz * S.tz;
      const ax = lx * mx + ux * S.yTop + fx * mz, ay = ly * mx + uy * S.yTop + fy * mz, az = lz * mx + uz * S.yTop + fz * mz;
      const cL = r.L, wx = p[0] + ax - ux * cL, wz = p[2] + az - uz * cL;
      let dfx = fx, dfz = fz, dl = Math.hypot(dfx, dfz) || 1; dfx /= dl; dfz /= dl;
      // selubung ban: tiga titik sepanjang arah gelinding
      let h = tanah(wx, wz); const d1 = S.r * .596, dr = S.r * .198, hf = tanah(wx + dfx * d1, wz + dfz * d1), hb = tanah(wx - dfx * d1, wz - dfz * d1);
      const e = .045, hl = tanah(wx + dfz * e, wz - dfx * e), hr = tanah(wx - dfz * e, wz + dfx * e);
      let sf = clamp((hf - hb) / (2 * d1), -1.4, 1.4), ss = clamp((hl - hr) / (2 * e), -1.2, 1.2); if (hf - dr > h) h = hf - dr; if (hb - dr > h) h = hb - dr;
      let nx = -(dfx * sf + dfz * ss), nz = -(dfz * sf - dfx * ss), ny = 1; const nl = 1 / Math.hypot(nx, ny, nz); nx *= nl; ny *= nl; nz *= nl;
      const du = ux * nx + uy * ny + uz * nz; r.kontak = false; r.N = 0;
      const oL = r.L; let Fz = 0, gaya0 = 0;
      if (du > .3) {
        const jr = ((p[0] + ax - wx) * nx + (p[1] + ay - h) * ny + (p[2] + az - wz) * nz), L = (jr - S.r) / du;
        if (L < S.Lmax) {
          r.kontak = true; nk++; const Lc = Math.max(L, -.012); const rx = ax - ux * (Lc + S.r), ry = ay - uy * (Lc + S.r), rz = az - uz * (Lc + S.r);
          const px = v[0] + w[1] * rz - w[2] * ry, py = v[1] + w[2] * rx - w[0] * rz, pz = v[2] + w[0] * ry - w[1] * rx, vn = px * nx + py * ny + pz * nz;
          Fz = S.k * (S.Lmax - Lc) - vn * (vn < 0 ? S.cb : S.cr); if (Lc < .01) { Fz += (.01 - Lc) * 3800 - Math.min(0, vn) * 24; }
          // batang stabilizer
          Fz += (this.roda[i ^ 1].L - Lc) * S.stab; Fz = clamp(Fz, 0, 260); r.L = Lc < 0 ? 0 : Lc; r.N = Fz;
          if (vn < -1.3 && this.udara > .25) this.mendarat = Math.max(this.mendarat, -vn);
          // arah roda
          const a = r.sz > 0 ? st * (1 + r.sx * st * .12) : 0, ca = Math.cos(a), sa = Math.sin(a); r.st = a;
          let gx = fx * ca + lx * sa, gy = fy * ca + ly * sa, gz = fz * ca + lz * sa, dn = gx * nx + gy * ny + gz * nz; gx -= dn * nx; gy -= dn * ny; gz -= dn * nz; const gl = 1 / Math.hypot(gx, gy, gz); gx *= gl; gy *= gl; gz *= gl;
          const sx = ny * gz - nz * gy, sy = nz * gx - nx * gz, sz = nx * gy - ny * gx;  // sisi kiri
          const vl = px * gx + py * gy + pz * gz, vs = px * sx + py * sy + pz * sz, sf2 = r.surf = permukaan(wx, wz);
          const mu = (sf2 === 0 ? 1.12 : sf2 === 1 ? .84 : .74) * this.setir.gigit[r.sz < 0 ? 1 : 0] * (1.06 - Math.min(.22, Fz * .006));
          const av = Math.abs(vl), k1 = (r.om * S.r - vl) / Math.max(av, 1.8) / .16, k2 = -vs / (av + .55) / .17, rho = Math.hypot(k1, k2) + 1e-6;
          const c = rho < 1 ? rho * (1.5 - .5 * rho * rho) : .84 + .16 / (1 + (rho - 1) * .55), fm = mu * Fz * c / rho; let f1 = fm * k1, f2 = fm * k2; if (this.setir.samping < 1) { const e = Math.hypot(k1 * this.setir.samping, k2) + 1e-6, d = e < 1 ? e * (1.5 - .5 * e * e) : .84 + .16 / (1 + (e - 1) * .55); f2 = mu * Fz * d / e * k2; }  // ban tetap menggigit ke samping saat digas
          const gel = (sf2 === 2 ? .085 : sf2 === 1 ? .05 : .022) * Fz * clamp(vl * 3, -1, 1); // hambatan gelinding
          r.slip = Math.hypot(r.om * S.r - vl, vs); gaya0 = f1; f1 -= gel;
          this.gaya(nx * Fz + gx * f1 + sx * f2, ny * Fz + gy * f1 + sy * f2, nz * Fz + gz * f1 + sz * f2, rx, ry + .012 * uy, rz);
        }
      }
      if (!r.kontak) { r.L = Math.min(S.Lmax, r.L + 1.6 * dt); r.slip = 0; r.st = r.sz > 0 ? st : 0; if (uy < .75) this.titik(ax - ux * r.L, ay - uy * r.L, az - uz * r.L, S.r, .75, 1500); }
      r.f0 = gaya0;
    }
    // putaran roda; depan-belakang terkunci poros, kiri-kanan lewat diferensial kental
    const Rd = this.roda, oD = (Rd[0].om + Rd[1].om) / 2, oB = (Rd[2].om + Rd[3].om) / 2;
    for (let i = 0; i < 4; i++) {
      const r = Rd[i], ax = r.sz > 0 ? oD : oB, lain = r.sz > 0 ? oB : oD; const bl = r.sz < 0; let t = (DRIFT ? bl ? Td / 2 : 0 : Td / 4) - r.f0 * S.r; if (!DRIFT) t += clamp((lain - ax) * .004, -.35, .35) + clamp((Rd[i ^ 1].om - r.om) * .0016, -.12, .12); else if (bl) t += clamp((Rd[i ^ 1].om - r.om) * .001, -.08, .08);
      const I = S.Iw + (DRIFT && !bl ? 0 : S.Id); let om = r.om + t / I * dt; const b = (DRIFT ? Tb * (bl ? .42 : .05) + .0004 : Tb / 4 + .004) / I * dt; om = Math.abs(om) <= b ? 0 : om - Math.sign(om) * b;
      // redam implisit: roda tak boleh melewati titik gelinding murni dalam satu langkah
      if (r.kontak) { const c = r.N * 6.3 * S.r * S.r / Math.max(Math.abs(vf), 1.8) / I * dt; om = r.om + (om - r.om) / (1 + c * .5); }
      om = clamp(om, -900, 900); const tr = (om - r.om) / dt * S.Iw; r.om = om; r.a = (r.a + om * dt) % 6.2831853;
      T[0] -= lx * tr; T[1] -= ly * tr; T[2] -= lz * tr;
    }
    this.nK = nk; this.udara = nk ? 0 : this.udara + dt;
    // lambung
    let atap = false; for (let i = 0; i < LAMBUNG.length; i++) { if (i > 3 && uy > .8 && i !== 4 && i !== 13) continue; const [a, b, c] = LAMBUNG[i]; if (this.titik(lx * a + ux * b + fx * c, ly * a + uy * b + fy * c, lz * a + uz * b + fz * c, 0, .3, 2600) && i > 4 && i < 13) atap = true; }
    this.benda(); if (DRIFT) this.jaga(nk);
    const sp = Math.hypot(v[0], v[1], v[2]), dr = .0125 * sp; F[0] -= dr * v[0]; F[1] -= dr * v[1]; F[2] -= dr * v[2];
    if (nk) { const df = .012 * vf * vf; F[0] -= ux * df; F[1] -= uy * df; F[2] -= uz * df; }
    // integrasi (inersia di sumbu bodi)
    for (let i = 0; i < 3; i++) { v[i] += F[i] / S.m * dt; p[i] += v[i] * dt; }
    const bx = (T[0] * lx + T[1] * ly + T[2] * lz) / S.I[0], by = (T[0] * ux + T[1] * uy + T[2] * uz) / S.I[1], bz = (T[0] * fx + T[1] * fy + T[2] * fz) / S.I[2], dp = 1 - (nk ? 1.2 : .9) * dt, dy = 1 - (nk ? this.setir.redam : .9) * dt;
    // bantuan stabilitas di udara: meredam guling, menyejajarkan bodi pelan-pelan
    if (!nk && this.udara > .03 && uy > .1 && this.setir.terbang > 0) { const a = this.setir.terbang, wf = w[0] * fx + w[1] * fy + w[2] * fz, wl = w[0] * lx + w[1] * ly + w[2] * lz, kr = (-ly * 26 - wf * 7) * a * dt, kp = Math.abs(g) < .08 ? ((fy + .05) * 14 - wl * 5) * a * dt : -wl * 1.2 * a * dt; w[0] += fx * kr + lx * kp; w[1] += fy * kr + ly * kp; w[2] += fz * kr + lz * kp; }
    w[0] = (w[0] + (lx * bx + ux * by + fx * bz) * dt) * dp; w[1] = (w[1] + (ly * bx + uy * by + fy * bz) * dt) * dy; w[2] = (w[2] + (lz * bx + uz * by + fz * bz) * dt) * dp;
    const wm = Math.hypot(w[0], w[1], w[2]); if (wm > 32) for (let i = 0; i < 3; i++) w[i] *= 32 / wm;
    const q = this.q, h = dt / 2, [x, y, z, ww] = q; q[0] += h * (w[0] * ww + w[1] * z - w[2] * y); q[1] += h * (w[1] * ww + w[2] * x - w[0] * z); q[2] += h * (w[2] * ww + w[0] * y - w[1] * x); q[3] += h * (-w[0] * x - w[1] * y - w[2] * z);
    const ql = 1 / Math.hypot(q[0], q[1], q[2], q[3]); for (let i = 0; i < 4; i++) q[i] *= ql; this.rot();
    this.terbalik = uy < .35 && sp < .7 ? (this.terbalik || 0) + dt : 0;
    if (this.balik > 0) { this.balik -= dt; const s = this.balikArah; T[0] = T[1] = T[2] = 0; const kr = (uy > .85 ? 0 : 1), roll = 7.5 * s * kr; const now = w[0] * fx + w[1] * fy + w[2] * fz, d = (roll - now) * Math.min(1, dt * 30); w[0] += fx * d; w[1] += fy * d; w[2] += fz * d; if (uy > .85) this.balik = 0; }
  }
  // sudut geser terlalu besar diredam supaya mobil tidak mudah berputar balik; tidak pernah menggerakkan setir
  jaga(nk) {
    const v = this.v, R = this.R, s = v[0] * R[0] + v[2] * R[6], f = v[0] * R[2] + v[2] * R[8], sp = Math.hypot(s, f); this.geserB = sp > .8 ? Math.atan2(s, f) : 0; if (nk < 2 || sp < 1) return;
    // sudut yang dapat dipertahankan mengikuti seberapa dalam pemain membelokkan setir ke dalam tikungan
    const b = this.geserB, w = this.w[1], j = this.setir.jaga, q = Math.min(1, sp / 3), b0 = this.setir.batas * (.2 + .8 * Math.max(0, -Math.sign(b) * this.servo)), lebih = Math.abs(b) - b0; if (Math.abs(b) > 2.3) return;
    if (lebih > 0) this.T[1] += Math.sign(b) * Math.min(lebih, .6) * j * q;
    if (w * b < 0 && Math.abs(b) > .7 * b0) this.T[1] -= w * SPEK.I[1] * j * 2 * Math.min(1, (Math.abs(b) / b0 - .7) / .3);   // laju putar yang memperbesar sudut diperlambat menjelang batas
  }
  // pembatas jalan di kedua sisi
  rel() {
    const p = this.p, R = this.R; for (let c = -1; c <= 1; c++) { const rx = R[2] * c * .15, ry = R[5] * c * .15, rz = R[8] * c * .15, x = p[0] + rx, z = p[2] + rz, l = latDi(x, z), a = Math.abs(l), pen = a - (TR.pembatas - .09); if (pen <= 0 || a > 4.5) continue; const e = .12; let gx = latDi(x + e, z) - latDi(x - e, z), gz = latDi(x, z + e) - latDi(x, z - e); const n = Math.hypot(gx, gz) || 1, s = -Math.sign(l); gx *= s / n; gz *= s / n; this.dorong(gx, 0, gz, Math.min(pen, .05), rx - gx * .08, ry, rz - gz * .08); }
  }
  tegakkan() { if (this.balik > 0) return; this.balik = 1.1; this.balikArah = this.R[3] > 0 ? -1 : 1; this.v[1] += 1.5; }
  benda() {
    if (DRIFT) this.rel();
    const p = this.p, R = this.R, sek = this.sekitar || benda;
    for (const o of sek) { const dx = p[0] - o.x, dz = p[2] - o.z; if (dx * dx + dz * dz > (o.r + .45) ** 2) continue; for (let c = -1; c <= 1; c++) { const rx = R[2] * c * .13, ry = R[5] * c * .13, rz = R[8] * c * .13, ex = dx + rx, ez = dz + rz, d = Math.hypot(ex, ez) || 1e-6, pen = o.r + .125 - d; if (pen <= 0 || p[1] + ry - .04 > o.y + o.h) continue; this.dorong(ex / d, 0, ez / d, Math.min(pen, .06), rx - ex / d * .1, ry, rz - ez / d * .1); } }
    for (let c = -1; c <= 1; c += 2) { const rx = R[2] * c * .13, ry = R[5] * c * .13, rz = R[8] * c * .13, x = p[0] + rx, z = p[2] + rz; let d; if ((d = PAGAR.x0 + .14 - x) > 0) this.dorong(1, 0, 0, d, rx, ry, rz); if ((d = x - PAGAR.x1 + .14) > 0) this.dorong(-1, 0, 0, d, rx, ry, rz); if ((d = PAGAR.z0 + .14 - z) > 0) this.dorong(0, 0, 1, d, rx, ry, rz); if ((d = z - PAGAR.z1 + .14) > 0) this.dorong(0, 0, -1, d, rx, ry, rz); }
  }
  dorong(nx, ny, nz, pen, rx, ry, rz, vo) {
    const v = this.v, w = this.w; let vx = v[0] + w[1] * rz - w[2] * ry, vy = v[1] + w[2] * rx - w[0] * rz, vz = v[2] + w[0] * ry - w[1] * rx; if (vo) { vx -= vo[0]; vy -= vo[1]; vz -= vo[2]; }
    const vn = vx * nx + vy * ny + vz * nz, f = Math.min(420, Math.max(0, Math.min(pen, .1) * 2600 - vn * 22)); const tx = vx - vn * nx, tz = vz - vn * nz, vt = Math.hypot(tx, tz) + 1e-6, ft = Math.min(.25 * f, vt * 8) / vt;
    this.gaya(nx * f - tx * ft, ny * f, nz * f - tz * ft, rx, ry, rz); if (vn < -.6) this.bentur = Math.max(this.bentur, -vn); return f;
  }
}
// senggolan antar mobil: dipanggil sesudah langkah(), sebagai impuls
export function senggol(a, b) {
  const dx = a.p[0] - b.p[0], dy = a.p[1] - b.p[1], dz = a.p[2] - b.p[2]; if (dx * dx + dy * dy + dz * dz > .36) return;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const A = [a.R[2] * i * .14, a.R[5] * i * .14, a.R[8] * i * .14], B = [b.R[2] * j * .14, b.R[5] * j * .14, b.R[8] * j * .14];
    const x = dx + A[0] - B[0], y = (dy + A[1] - B[1]) * .6, z = dz + A[2] - B[2], d = Math.hypot(x, y, z) || 1e-6, pen = .255 - d; if (pen <= 0) continue;
    const n = [x / d, y / d, z / d], rv = (a.v[0] - b.v[0]) * n[0] + (a.v[1] - b.v[1]) * n[1] + (a.v[2] - b.v[2]) * n[2], J = Math.max(0, Math.min(pen, .05) * 1400 - rv * 14) * DT / SPEK.m;
    for (let k = 0; k < 3; k++) { a.v[k] += n[k] * J; b.v[k] -= n[k] * J; }
    const yA = (A[2] * n[0] - A[0] * n[2]) * J * SPEK.m / SPEK.I[1] * .6, yB = (B[2] * n[0] - B[0] * n[2]) * J * SPEK.m / SPEK.I[1] * .6; a.w[1] += yA; b.w[1] -= yB; if (rv < -.5) a.bentur = Math.max(a.bentur, -rv), b.bentur = Math.max(b.bentur, -rv);
  }
}
