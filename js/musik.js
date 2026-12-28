// Lagu tema "Apex Precision" (Gemini, 174 BPM). Diolah tools/olah-musik.py. Menu: intro berulang; hitung mundur: menanjak sampai drop jatuh tepat di GO; balapan: 64 bar berulang tanpa jeda.
const BERKAS = 'assets/musik/apex.m4a', DROP = 22.307, MENU = [.128, 22.196966], BALAP = [22.196966, 110.472828], KERAS = { menu: .42, hitung: .36, balap: .27, selesai: .15 };
export class Musik {
  constructor(sr) { this.sr = sr; this.on = true; this.babak = 'menu'; this.buf = null; }
  // diunduh setelah sentuhan pertama saja. 32 kHz (HP RAM kecil: mono) supaya hasil urainya 14-28 MB, bukan 42 MB
  async muat() {
    if (this.buf || this.janji) return this.janji; this.gagal = false; this.memuat = true; return this.janji = (async () => { const r = await fetch(BERKAS); if (!r.ok) throw new Error(BERKAS); const d = await r.arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext; let b; try { b = await new O(2, 1, 32000).decodeAudioData(d.slice(0)); } catch { b = await this.sr.c.decodeAudioData(d); }
      if (navigator.deviceMemory <= 4 && b.numberOfChannels > 1) { const m = this.sr.c.createBuffer(1, b.length, b.sampleRate), t = m.getChannelData(0), k = b.getChannelData(0), n = b.getChannelData(1); for (let i = 0; i < t.length; i++) t[i] = (k[i] + n[i]) * .5; b = m; } this.buf = b; this.memuat = false; this.terapkan(); })().catch(e => { console.warn('musik:', e.message); this.janji = null; this.memuat = false; this.gagal = true; });
  }
  get siap() { return this.on && this.sr.c; }
  putar(mulai, ulang, naik = .05) { const c = this.sr.c, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf; s.loop = true; [s.loopStart, s.loopEnd] = ulang; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + naik); s.connect(g); g.connect(this.g); s.start(t, mulai); this.henti(naik); this.s = s; this.gs = g; this.mulaiT = t - mulai; }
  henti(l = .3) { if (!this.s) return; const t = this.sr.c.currentTime; this.gs.gain.cancelScheduledValues(t); this.gs.gain.setValueAtTime(this.gs.gain.value, t); this.gs.gain.linearRampToValueAtTime(0, t + l); this.s.stop(t + l + .02); this.s = null; }
  volume(l = .25) { this.g.gain.setTargetAtTime(KERAS[this.babak], this.sr.c.currentTime, l); }
  // babak: menu | hitung (sisa detik menuju GO) | balap | selesai
  ke(babak, sisa = 0) { this.babak = babak; this.goT = babak === 'hitung' && this.sr.c ? this.sr.c.currentTime + sisa : 0; this.terapkan(true); }
  terapkan(baru) {
    if (!this.siap) { if (this.sr.c) this.henti(.1); return; } if (!this.g) { this.g = this.sr.c.createGain(); this.g.gain.value = KERAS[this.babak]; this.g.connect(this.sr.m); } if (!this.buf) { this.muat(); return; }
    const c = this.sr.c, b = this.babak; this.volume(b === 'selesai' ? .6 : .15); if (b === 'menu') { if (baru || !this.s) this.putar(MENU[0], MENU, .4); } else if (b === 'hitung') this.putar(Math.max(MENU[0], DROP - (this.goT - c.currentTime)), BALAP, .12);   // terlambat terunduh pun tetap sejalan dengan GO
    else if (b === 'balap') { if (baru || !this.s) this.putar(BALAP[0] + .1, BALAP, .02); } else if (!this.s) this.putar(BALAP[0] + .1, BALAP, .4);
  }
  go() { this.babak = 'balap'; if (this.g) this.volume(.15); }
  nyala(b) { if (this.on === b) return; this.on = b; this.terapkan(); }
}
