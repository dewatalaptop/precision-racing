import { GERIGI } from './dunia.js';
import { ASPAL, PEMULA } from './trek.js';
import { T } from './trek.js';
import { bahan, RASIO, ACUAN } from './mesin.js';
// Semua suara dihitung, tanpa unduhan. Motor, gigi, dan gardan dari js/mesin.js mengikuti putaran roda di fisika; di sini dicampur menurut beban, jarak, dan arah.
const GIGI_P = PEMULA ? 1.35 : 1, LEDAK = PEMULA ? 404 : ASPAL ? 470 : 610, jepit = (v, a, b) => v < a ? a : v > b ? b : v;   // putaran motor/detik saat melaju penuh
export class Suara {
  constructor() { this.on = true; this.c = null; }
  siapkan() { return this.b ||= bahan(44100); }   // dihitung saat memuat, supaya sentuhan pertama tidak tersendat
  mulai() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }   // iPhone: tetap bersuara walau tombol senyap di samping aktif
    this.rakit(new A()); this.c.resume();
  }
  rakit(c) {
    this.c = c; const m = this.m = c.createGain(); m.gain.value = this.on ? .8 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .004; k.release.value = .16; m.connect(k); k.connect(c.destination);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.n = n;
    const B = this.siapkan(); this.w = {}; for (const j in B) { const q = c.createBuffer(1, B[j].length, 44100); q.getChannelData(0).set(B[j]); this.w[j] = q; }
    // kotak suara bodi: resonansi kolong & bodi plastik tetap di tempatnya sementara nada motor menyapu melewatinya
    let u = this.bodi = c.createBiquadFilter(); u.type = 'highpass'; u.frequency.value = 130; for (const [t, f, Q, g] of [['peaking', 760, 1.6, 4], ['peaking', 1750, 2.2, 5], ['peaking', 3100, 2.6, 3.5], ['highshelf', 6200, 1, -9]]) { const e = c.createBiquadFilter(); e.type = t; e.frequency.value = f; e.Q.value = Q; e.gain.value = g; u.connect(e); u = e; } u.connect(m);
    this.motor = [0, 1, 2, 3].map(i => this.buatMotor(i ? .55 : 1)); const putar = (b, v = 1) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = v; s.start(0, Math.random()); return s; }, keras = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; }, saring = (t, f, Q) => { const q = c.createBiquadFilter(); q.type = t; q.frequency.value = f; q.Q.value = Q; return q; }, rangkai = (...x) => x.reduce((p, q) => (p.connect(q), q));
    const f = this.fTanah = saring('bandpass', 500, .7), g = this.gTanah = keras(); rangkai(putar(n), f, g, m);
    this.sKeri = putar(this.w.kerikil); this.gKeri = keras(); rangkai(this.sKeri, this.gKeri, m);   // tanah: kerikil ke kolong
    this.fDecit = saring('bandpass', 1900, 5); this.gDecit = keras(); rangkai(putar(n, .9), this.fDecit, this.gDecit, m);   // aspal: karet terseret
    this.sServo = putar(this.w.lepas, .5); this.gServo = keras(); rangkai(this.sServo, saring('bandpass', 1500, .8), this.gServo, m);   // roda gigi kecil servo kemudi
    this.pwm = c.createOscillator(); this.pwm.frequency.value = 7900; this.gPwm = keras(); rangkai(this.pwm, this.gPwm, m); this.pwm.start();   // denyut ESC saat motor baru berputar & mengerem
    rangkai(putar(n, .5), saring('lowpass', 420, 1), keras(.022), m);
    const kr = this.kerb = c.createOscillator(), kf = saring('lowpass', 520, 1), kg = this.gKerb = keras(); kr.type = 'square'; kr.frequency.value = 40; rangkai(kr, kf, kg, m); kr.start();   // getar kerb: nadanya jumlah gerigi yang dilindas per detik
  }
  buatMotor(v) { const c = this.c, f = c.createBiquadFilter(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), s = ['beban', 'lepas'].map(j => { const q = c.createBufferSource(), g = c.createGain(); q.buffer = this.w[j]; q.loop = true; q.playbackRate.value = .01; g.gain.value = 0; q.connect(g); g.connect(f); q.start(0, Math.random() * 1.5); return [q, g]; }); f.type = 'lowpass'; f.frequency.value = 9000; f.Q.value = .4; f.connect(p); p.connect(this.bodi); return { s, f, p, v, muat: 0, om: 0 }; }
  perbarui(mobil, kam, main, kawanan, t = this.c?.currentTime) {
    if (!this.c) return; if (T.suara && main && t > (this.tk || 0)) { this.tk = t + .5 + Math.random() * (T.suara === 1 ? 2 : 4.5); this.kicau(); }
    if (kawanan && main && t > (this.tg || 0)) for (const e of kawanan.ekor) if (e.jenis === 'gajah' && Math.hypot(e.x - mobil[0].p[0], e.z - mobil[0].p[2]) < 5.5) { this.tg = t + 14 + Math.random() * 10; this.terompet(); break; }
    const dt = jepit(t - (this.tp ?? t), .004, .1), K = kam.e; this.tp = t;
    this.motor.forEach((M, i) => {
      const m = mobil[i]; if (!m || !main) { for (const [, g] of M.s) g.gain.setTargetAtTime(0, t, .05); if (!i) this.gPwm.gain.setTargetAtTime(0, t, .05); return; } let om = 0; for (const r of m.roda) om += r.om * .25; om = Math.abs(om); const put = om / 6.2832 * RASIO * GIGI_P, x = Math.min(1.25, put / LEDAK);
      const d = Math.hypot(m.p[0] - K[0], m.p[1] - K[1], m.p[2] - K[2]), dk = 1 / (1 + (d / 2.6) ** 1.6), dx = m.p[0] - K[0], dz = m.p[2] - K[2], vr = d > .5 ? ((m.v[0] - (kam.v?.[0] || 0)) * dx + (m.v[2] - (kam.v?.[2] || 0)) * dz) / d : 0;
      // beban gigi: torsi motor dari fisika, ditambah tekanan gas saat laju sudah tetap; lepas gas = gigi hanya terbawa roda
      const isi = m.gas > .04 ? jepit(.3 + .75 * m.beban, 0, 1) : m.gas < -.04 ? jepit(.25 * m.beban, 0, .3) : 0; M.muat += (isi - M.muat) * Math.min(1, dt * 22);
      const laju = put / ACUAN / (1 + jepit(vr / 343, -.1, .1)) * (1 - .012 * M.muat * m.beban), k = .06 + .94 * x ** .75, ada = jepit(put / 5, 0, 1), dekat = dk * M.v * ada;
      const [[qb, gb], [ql, gl]] = M.s; for (const q of [qb, ql]) q.playbackRate.setTargetAtTime(Math.max(.004, laju), t, .014);
      gb.gain.setTargetAtTime(dekat * k * (.12 + .62 * M.muat) * (M.muat > .02 ? 1 : 0), t, .02); gl.gain.setTargetAtTime(dekat * k * (.40 - .22 * M.muat), t, .03);
      M.f.frequency.setTargetAtTime((3200 + 6800 * Math.max(x, M.muat)) / (1 + d * .05), t, .04);   // udara & bodi meredam nada tinggi dari jauh
      if (M.p.pan) { const z = [kam.t[0] - K[0], kam.t[2] - K[2]], l = Math.hypot(...z) || 1; M.p.pan.setTargetAtTime(jepit((-dx * z[1] + dz * z[0]) / l / (d + .5), -.7, .7), t, .05); }
      if (!i) { const mula = (1 - jepit(put / (LEDAK * .3), 0, 1)) * ada; this.gPwm.gain.setTargetAtTime(dk * (m.gas > .04 ? .006 * mula : m.gas < -.04 && put > 8 ? .0012 : 0), t, .02); }
    });
    const p = mobil[0], v = Math.abs(p.vf); let sl = 0, k = 0, ru = 0, lentur = 0; const L = this.pL ||= [0, 0, 0, 0]; p.roda.forEach((r, i) => { if (r.kontak) { sl += r.slip; k++; if (r.surf) ru += .25; } lentur = Math.max(lentur, (L[i] - r.L) / dt); L[i] = r.L; }); sl /= k || 1;
    const d = Math.hypot(p.p[0] - K[0], p.p[1] - K[1], p.p[2] - K[2]), jr = main && k ? k / 4 / (1 + d * .12) : 0, seret = ASPAL ? jepit((sl - 1.4) / 4, 0, 1) * (1 - ru) : 0;
    this.gTanah.gain.setTargetAtTime(jr * (ASPAL ? Math.min(.15, v * .0035 + seret * .05 + ru * Math.min(.12, v * .014)) : Math.min(.11, v * .0045 + sl * .005)), t, .03); this.fTanah.frequency.setTargetAtTime(ASPAL ? 500 + v * 60 + seret * 900 + ru * 1500 : 260 + v * 38 + sl * 18, t, .05);
    this.gDecit.gain.setTargetAtTime(jr * seret * Math.min(1, v / 5) * .13, t, .035); this.fDecit.frequency.setTargetAtTime(1500 + v * 26 + sl * 60, t, .05);
    this.gKeri.gain.setTargetAtTime(ASPAL ? 0 : jr * jepit((v * .5 + sl * 1.2 - .8) * .016, 0, .15) * (1 - ru * .6), t, .04); this.sKeri.playbackRate.setTargetAtTime(jepit(.8 + v * .02, .8, 1.15), t, .06);
    // servo kemudi: "zzt" pendek tiap setir bergerak, jelas saat pelan dan tenggelam oleh motor saat kencang
    const ls = Math.abs(p.servo - (this.ps ?? p.servo)) / dt; this.ps = p.servo; this.gServo.gain.setTargetAtTime(main && ls > .5 ? jepit(ls / 9, 0, 1) * .11 / (1 + d * .5) : 0, t, .012); this.sServo.playbackRate.setTargetAtTime(.35 + jepit(ls / 9, 0, 1) * .75, t, .012);
    if (main && lentur > 1.7 && t > (this.tl || 0)) { this.tl = t + .07; this.ketuk('sasis', Math.min(.13, (lentur - .8) * .045) / (1 + d * .15), 1.1 + Math.random() * .3, t, 1100); }   // suspensi & sasis berderak di gundukan
    if (ASPAL) { const kb = main ? Math.min(1, p.diKerb || 0) : 0; this.gKerb.gain.setTargetAtTime(kb * Math.min(.1, v * .012) / (1 + d * .12), t, .012); if (kb) this.kerb.frequency.setTargetAtTime(Math.max(12, v * GERIGI.f / 6.283), t, .02); }
  }
  ketuk(j, v, laju = 1, t = this.c.currentTime, terang = 9000) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); this.rg = ((this.rg ?? 0) + 1 + (Math.random() * 2 | 0)) % 3; s.buffer = this.w[j + this.rg]; s.playbackRate.value = laju; f.type = 'lowpass'; f.frequency.value = terang; f.Q.value = .3; g.gain.value = v; s.connect(f); f.connect(g); g.connect(this.m); s.start(t); s.onended = () => g.disconnect(); }
  // kicau: rangkaian siulan pendek; terompet: suara gajah saat mobil mendekat
  kicau() { const c = this.c, t0 = c.currentTime, f0 = 2200 + Math.random() * 2300, n = 2 + Math.random() * 5 | 0, p = c.createStereoPanner?.(), k = Math.random() < .5 ? 1.25 : .8, l = .05 + Math.random() * .09; if (p) { p.pan.value = Math.random() * 1.6 - .8; p.connect(this.m); } for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), t = t0 + i * l * 1.7; o.frequency.setValueAtTime(f0 * (1 + Math.random() * .08), t); o.frequency.exponentialRampToValueAtTime(f0 * k, t + l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.012 + Math.random() * .012, t + l * .3); g.gain.linearRampToValueAtTime(0, t + l); o.connect(g); g.connect(p || this.m); o.start(t); o.stop(t + l + .02); } }
  terompet() { const c = this.c, t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = .9; for (const [k, w] of [[1, 'sawtooth'], [1.51, 'square']]) { const o = c.createOscillator(); o.type = w; o.frequency.setValueAtTime(260 * k, t); o.frequency.exponentialRampToValueAtTime(620 * k, t + .18); o.frequency.setValueAtTime(610 * k, t + .55); o.frequency.exponentialRampToValueAtTime(330 * k, t + 1.05); o.connect(f); o.start(t); o.stop(t + 1.15); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .08); g.gain.setValueAtTime(.08, t + .6); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); f.connect(g); g.connect(this.m); }
  bip(f = 880, l = .12, v = .12, tunda = 0) { if (!this.c) return; const c = this.c, t = c.currentTime + tunda, o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.setValueAtTime(v, t + l); g.gain.linearRampToValueAtTime(0, t + l + .03); o.connect(g); g.connect(this.m); o.start(t); o.stop(t + l + .05); }
  esc() { [660, 880, 1175].forEach((f, i) => this.bip(f, .07, .045, i * .11)); this.bip(1760, .16, .045, .45); }
  // jatuh: "bruk" tumpul suspensi mentok + tamparan sasis + derik. Tabrakan: "tak" kering bodi plastik tipis. Makin keras makin terang bunyinya.
  bentur(k, plastik) { if (!this.c) return; const t = this.c.currentTime; if (t - (this.tb || 0) < .09) return; this.tb = t; const v = jepit(k * .11, .05, .62), r = .92 + Math.random() * .18, terang = 900 + k * 1300; if (plastik) { this.ketuk('plastik', v, r, t, terang + 1800); this.ketuk('sasis', v * .5, r, t, 700); } else { this.ketuk('sasis', v, r, t, terang); if (k > 2.2) this.ketuk('plastik', v * .22, r * .9, t + .012, 3200); } }
  bisu(b) { this.on = !b; if (this.m) this.m.gain.setTargetAtTime(b ? 0 : .8, this.c.currentTime, .05); }
  jeda(b) { if (this.c) b ? this.c.suspend() : this.c.resume(); }
}
