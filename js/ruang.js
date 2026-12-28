// Main bareng: ruang balap 2-5 pemain. Firebase Realtime Database (proyek flytap-ca3ee, Singapura) hanya untuk daftar pemain, aba-aba, dan mempertemukan ponsel;
// posisi mobil dikirim LANGSUNG antar ponsel (WebRTC). Ponsel yang tidak bisa tersambung langsung memakai jalur cadangan lewat Firebase, hanya selama balapan.
// ruang/{kode} = { t: dibuat, h: slot pembuat, a: { v, trek, lap, n: balapan ke-, s: tunggu|balap, m: waktu server GAS, u: urutan grid }, p: { slot: {i,n,m,w,e,o,s,j,f} }, r: sinyal, g: posisi cadangan, x: dikeluarkan }
import { MAKS, VERSI_PAKET, keTeks, dariTeks, kodeAcak, penerus } from './paket.js';
const SDK = 'https://www.gstatic.com/firebasejs/9.23.0/', EMU = location.hostname === 'localhost' && new URLSearchParams(location.search).has('emu'), PAKSA = new URLSearchParams(location.search).get('jalur');   // ?jalur=cadangan untuk uji
const ES = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], TIAP = { langsung: 50, cadangan: 125 };
let F, db, janji, beda = 0, teliti = null, sambung = false; const pendengarS = new Set();
const siap = () => janji ||= (async () => { const [a, d] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-database.js')]); F = d; const app = a.initializeApp({ apiKey: 'AIzaSyDH6cBMyBCNdzG_tdJNs28AZZIm8HnO8l4', projectId: 'flytap-ca3ee', appId: '1:690738199480:web:b1b442690440db79016d4d', databaseURL: 'https://flytap-ca3ee-default-rtdb.asia-southeast1.firebasedatabase.app' }, 'ruang'); db = F.getDatabase(app); if (EMU) F.connectDatabaseEmulator(db, '127.0.0.1', 9000);
  F.onValue(F.ref(db, '.info/serverTimeOffset'), s => { if (!teliti) beda = s.val() || 0; }); F.onValue(F.ref(db, '.info/connected'), s => { sambung = !!s.val(); for (const f of pendengarS) f(sambung); }); })().catch(e => { janji = null; throw e; });
const objek = v => Object.fromEntries(Object.entries(v || {}).filter(([, q]) => q));   // kunci 0-4 bisa datang sebagai larik berlubang
const jam0 = Date.now() - performance.now();   // jam yang tidak ikut meloncat bila jam ponsel disetel
export const kini = () => jam0 + performance.now() + beda;
// paket gratis hanya melayani 100 sambungan sekaligus: sambungan dibuka saat masuk ruang dan dilepas begitu keluar
let ruangKini = null; const nyala = ya => { if (!F || (!ya && ruangKini && !ruangKini.tertutup)) return; ya ? F.goOnline(db) : F.goOffline(db); };
const acakId = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => 'abcdefghijklmnopqrstuvwxyz234567'[v & 31]).join('');
const batas = (p, ms, pesan) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(pesan)), ms))]);
export const lokal = { ambil() { try { return JSON.parse(sessionStorage.getItem('laterit.ruang')); } catch { return null; } }, simpan(v) { try { v ? sessionStorage.setItem('laterit.ruang', JSON.stringify(v)) : sessionStorage.removeItem('laterit.ruang'); } catch { } } };

export class Ruang {
  constructor({ berubah, posisi, tamat }) { ruangKini = this; Object.assign(this, { berubah, posisi, tamat }); this.d = null; this.kode = ''; this.aku = -1; this.tali = new Map(); this.dengarG = new Map(); this.lepas = []; this.kirimT = { l: 0, c: 0 }; this.antre = 0; this.pakai = { langsung: 0, cadangan: 0 }; this.e = acakId(8); this.tertutup = true; }
  ref(p = '') { return F.ref(db, 'ruang/' + this.kode + (p && '/' + p)); }
  get aturan() { return this.d?.a; } get pemain() { return this.d?.p || {}; } get diriku() { return this.pemain[this.aku]; } get tuan() { return this.d && +this.d.h === this.aku; } get sambung() { return sambung; }
  async buat({ nama, mobil, trek, lap }) {
    await batas(siap(), 15000, 'Tidak bisa menghubungi server. Periksa internet.'); nyala(true); this.i = acakId(12); this.buangSisa();
    for (let q = 0; q < 6; q++) { this.kode = kodeAcak(); try { await batas(F.set(this.ref(), { t: F.serverTimestamp(), h: '0', a: { v: VERSI_PAKET, trek, lap, n: 0, s: 'tunggu' }, p: { 0: this.isiku(nama, mobil, kini()) } }), 12000, 'Server tidak menjawab. Coba lagi.'); try { const s = JSON.parse(localStorage.getItem('laterit.ruangku') || '[]'); s.unshift([this.kode, Date.now()]); localStorage.setItem('laterit.ruangku', JSON.stringify(s.slice(0, 12))); } catch { } this.aku = 0; return this.buka(); } catch (e) { if (!/PERMISSION/i.test(e.code + e.message)) throw e; } }   // kode sudah dipakai: coba kode lain
    throw new Error('Belum bisa membuat ruang. Coba lagi.');
  }
  isiku(nama, mobil, w) { this.nama = nama; this.mobil = mobil; this.w = w; return { i: this.i, n: nama, m: mobil, w, e: this.e, o: 1, s: 0, j: this.butuhT || '' }; }
  // ruang buatan ponsel ini yang tertinggal (semua pemain putus bersamaan) dihapus supaya tidak menumpuk
  async buangSisa() { try { const s = JSON.parse(localStorage.getItem('laterit.ruangku') || '[]'), sisa = []; for (const [k, t] of s) { if (k === this.kode) continue; if (Date.now() - t < 36e5) { sisa.push([k, t]); continue; } const v = (await F.get(F.ref(db, 'ruang/' + k))).val(); if (v && !penerus(v.p)) await F.remove(F.ref(db, 'ruang/' + k)); } localStorage.setItem('laterit.ruangku', JSON.stringify(sisa)); } catch { } }
  async masuk({ kode, nama, mobil, i }) {
    await batas(siap(), 15000, 'Tidak bisa menghubungi server. Periksa internet.'); nyala(true); this.kode = kode; this.i = i || acakId(12); const v = (await batas(F.get(this.ref()), 12000, 'Server tidak menjawab. Coba lagi.')).val();
    if (!v?.a) throw new Error(`Ruang ${kode} tidak ditemukan. Periksa kodenya.`); if (v.a.v !== VERSI_PAKET) throw new Error('Versi game berbeda. Tutup lalu buka lagi gamenya di semua ponsel.'); if (v.x?.[this.i]) throw new Error('Kamu dikeluarkan dari ruang ini.');
    const p = objek(v.p), lama = Object.keys(p).find(k => p[k].i === this.i), slot = lama != null ? [lama] : [0, 1, 2, 3, 4].map(String).filter(k => !p[k] || (p[k].o !== 1 && kini() - p[k].o > 45e3));
    for (const k of slot) { const w = lama != null ? p[k].w : kini(); if (p[k] && lama == null) await F.remove(this.ref('p/' + k)).catch(() => { }); const h = await batas(F.runTransaction(this.ref('p/' + k), q => q && q.i !== this.i ? undefined : { ...this.isiku(nama, mobil, w), ...(q?.f ? { f: q.f } : {}) }, { applyLocally: false }), 12000, 'Server tidak menjawab. Coba lagi.').catch(e => { if (/PERMISSION|disconnect|maxretry/i.test(e.message)) return null; throw e; }); if (h?.committed) { this.aku = +k; return this.buka(); } }
    throw new Error(`Ruang ${kode} sudah penuh (${MAKS} pemain).`);
  }
  async buka() {
    this.tertutup = false; lokal.simpan({ k: this.kode, i: this.i }); let pertama; const datang = new Promise(ok => { pertama = ok; });
    await F.remove(this.ref('r/' + this.aku)).catch(() => { });
    // hanya mendengar yang perlu: posisi cadangan (g) dan sinyal milik orang lain (r) tidak ikut terunduh
    this.isi = {}; for (const [k, j] of [['h', 'h'], ['a', 'a'], ['p', 'p'], ['x', 'x/' + this.i], ['r', 'r/' + this.aku]]) this.lepas.push(F.onValue(this.ref(j), s => { this.isi[k] = s.val(); if (['h', 'a', 'p', 'x', 'r'].every(q => q in this.isi)) this.tiba(pertama); }, e => { console.warn('ruang:', e.message); this.tutup('Sambungan ke ruang ditolak server.'); }));
    const f = ok => { if (ok) this.hadir(); this.berubah(); }; pendengarS.add(f); this.lepas.push(() => pendengarS.delete(f)); await this.hadir(); this.tk = setInterval(() => this.detak(), 500); await batas(datang, 12000, 'Server tidak menjawab. Coba lagi.'); this.cocokkanJam(6); return this;
  }
  // jam semua ponsel disamakan ke jam server: beberapa kali bertanya, dipakai jawaban tercepat. Tidak pernah diubah selama balapan.
  async cocokkanJam(kali) { if (this.mengukur) return; this.mengukur = true; try { for (let i = 0; i < kali && !this.tertutup && !this.balapan; i++) { const r = this.ref('c/' + this.aku); let v = null; const l = F.onValue(r, s => { v = s.val(); }, () => { }); try { const a = jam0 + performance.now(); await F.set(r, F.serverTimestamp()); const b = jam0 + performance.now(), q = { rtt: b - a, beda: v - (a + b) / 2, t: b }; if (v && !this.balapan && this.aturan?.s !== 'balap' && (!teliti || q.rtt < teliti.rtt * 1.15 || b - teliti.t > 6e5)) { teliti = q; beda = q.beda; } } finally { l(); } await new Promise(ok => setTimeout(ok, 250)); } } catch (e) { console.warn('jam:', e.message); } this.mengukur = false; this.jamT = performance.now(); }
  async hadir() { if (this.tertutup || !sambung) return; try { await F.onDisconnect(this.ref(`p/${this.aku}/o`)).set(F.serverTimestamp()); if (this.d && !this.tertutup) { const v = (await F.get(this.ref(`p/${this.aku}`))).val(); if (this.tertutup) return; if (!v) { if (!this.keluarkan) await F.set(this.ref(`p/${this.aku}`), this.isiku(this.nama, this.mobil, this.w)); } else if (v.i === this.i && v.o !== 1) await F.set(this.ref(`p/${this.aku}/o`), 1); } } catch (e) { console.warn('hadir:', e.message); } }
  tiba(pertama) {
    if (this.tertutup) return; const v = this.isi; if (v.x) { this.keluarkan = true; return this.tutup('Kamu dikeluarkan dari ruang.'); } if (!v.a) return this.tutup('Ruang sudah ditutup.'); this.d = { h: v.h, a: v.a, p: objek(v.p), r: objek(v.r) };
    const d = this.diriku; if (d && d.i !== this.i) return this.tutup('Tempatmu di ruang sudah dipakai pemain lain.'); if (!d && pertama) this.hadir(); this.urusTali(); pertama?.(); this.berubah();
  }
  // ---- sambungan langsung antar ponsel: yang nomor tempatnya lebih kecil menelepon
  urusTali() {
    const p = this.pemain; for (const [k, t] of this.tali) if (!p[k] || p[k].e !== t.e) { t.tutup(); this.tali.delete(k); this.hentiDengar(k); }
    for (const k in p) { if (+k === this.aku || this.tali.has(k)) continue; this.tali.set(k, new Tali(this, k, p[k].e)); }
    const s = this.d.r; if (s) for (const k in s) { this.tali.get(k)?.sinyal(s[k]); }
    for (const k in p) if (+k !== this.aku && this.tali.get(k)) this.tali.get(k).minta = (p[k].j || '').includes(this.aku);
  }
  sinyal(ke, isi) { return F.set(this.ref(`r/${ke}/${this.aku}`), JSON.stringify(isi)).catch(e => console.warn('sinyal:', e.message)); }
  detak() {
    if (this.tertutup || !this.d) return; let j = ''; for (const [k, t] of this.tali) { t.detak(); if (!t.lancar) j += k; } if (j !== this.butuhT) { this.butuhT = j; if (sambung && this.diriku) F.set(this.ref(`p/${this.aku}/j`), j).catch(() => { this.butuhT = null; }); }
    for (const [k, t] of this.tali) { const perlu = this.balapan && !t.lancar; if (perlu && !this.dengarG.has(k)) this.dengarG.set(k, F.onValue(this.ref('g/' + k), s => { const b = s.val() && dariTeks(s.val()); if (b) { this.pakai.cadangan++; this.posisi(+k, b); } })); else if (!perlu) this.hentiDengar(k); }
    if (sambung && !this.balapan && this.aturan.s === 'tunggu' && performance.now() - (this.jamT ?? performance.now()) > 60e3) this.cocokkanJam(2);
    // pembuat ruang hilang: yang paling lama di ruang menggantikan
    const h = this.pemain[this.d.h]; if (sambung && (!h || (h.o !== 1 && kini() - h.o > (this.aturan.s === 'tunggu' ? 30e3 : 8000))) && +penerus(this.pemain) === this.aku) F.set(this.ref('h'), String(this.aku)).catch(() => { });
    if (this.tuan && sambung) for (const k in this.pemain) { const q = this.pemain[k]; if (+k !== this.aku && q.o !== 1 && this.aturan.s === 'tunggu' && kini() - q.o > 45e3) F.remove(this.ref('p/' + k)).catch(() => { }); }
  }
  hentiDengar(k) { const f = this.dengarG.get(k); if (f) { f(); this.dengarG.delete(k); } }
  // kirim posisi: langsung ke yang tersambung; lewat server hanya bila ada peserta yang memintanya
  kirim(isi, peserta) { const t = performance.now(); if (t - this.kirimT.l >= TIAP.langsung - 4) { this.kirimT.l = t; const b = isi(); for (const q of this.tali.values()) if (q.kirim(b)) this.pakai.langsung++; } if (sambung && this.antre < 2 && t - this.kirimT.c >= TIAP.cadangan - 4 && [...this.tali].some(([k, q]) => q.minta && peserta.includes(k) && this.pemain[k]?.o === 1)) { this.kirimT.c = t; this.antre++; F.set(this.ref('g/' + this.aku), keTeks(isi())).catch(() => { }).finally(() => { this.antre--; }); } }   // paling banyak 2 kiriman menunggu jawaban: jaringan lambat = lebih jarang, bukan menumpuk
  // ---- perintah
  ubah(o) { return F.update(this.ref('p/' + this.aku), o).catch(e => console.warn('ubah:', e.message)); }
  atur(o) { return F.update(this.ref('a'), o); }
  keluarkanPemain(k) { const i = this.pemain[k]?.i; if (!i) return; return F.update(this.ref(), { ['x/' + i]: 1, ['p/' + k]: null }); }
  async pergi() { if (this.tertutup) return; const sendiri = !Object.keys(this.pemain).some(k => +k !== this.aku && this.pemain[k].o === 1), aku = this.aku, r = this.ref(), p = this.ref('p/' + aku), o = this.ref(`p/${aku}/o`), h = this.ref('h'), q = { ...this.pemain }; delete q[aku]; const ganti = this.tuan && penerus(q); this.tutup(); try { await F.onDisconnect(o).cancel(); if (sendiri) await F.remove(r); else { if (ganti != null && ganti !== false) await F.set(h, ganti); await F.remove(p); } } catch (e) { console.warn('pergi:', e.message); } nyala(false); }
  tutup(pesan) { if (this.tertutup) return; this.tertutup = true; clearInterval(this.tk); this.lepas.forEach(f => f()); this.lepas = []; for (const k of [...this.dengarG.keys()]) this.hentiDengar(k); for (const t of this.tali.values()) t.tutup(); this.tali.clear(); lokal.simpan(null); if (pesan != null) { setTimeout(() => nyala(false), 1500); this.tamat(pesan); } }
}

class Tali {
  constructor(r, k, e) { this.r = r; this.k = k; this.e = e; this.akhir = -1e9; this.minta = false; this.mulaiT = performance.now(); this.ulang = 0; this.dc = null; this.pc = null; this.sah = ''; if (+k > r.aku) this.telepon(); }
  get lancar() { return this.dc?.readyState === 'open' && performance.now() - this.akhir < 2500; }
  baru() { this.pc?.close(); this.dc = null; this.mulaiT = performance.now(); if (PAKSA === 'cadangan' || typeof RTCPeerConnection === 'undefined') return null; try { return this.pc = new RTCPeerConnection({ iceServers: EMU ? [] : ES }); } catch { return this.pc = null; } }
  pasang(dc) { this.dc = dc; dc.binaryType = 'arraybuffer'; dc.onopen = () => { this.akhir = performance.now(); }; dc.onmessage = m => { this.akhir = performance.now(); if (m.data.byteLength > 1) this.r.posisi(+this.k, m.data); }; }
  // satu kiriman berisi semua alamat (menunggu sebentar pengumpulan alamat), jadi hanya 2 tulisan per pasangan pemain
  async lengkap(pc) { if (pc.iceGatheringState !== 'complete') await new Promise(ok => { const t = setTimeout(ok, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); }); return pc.localDescription?.sdp; }
  async telepon() { const pc = this.baru(); if (!pc) return; try { this.pasang(pc.createDataChannel('p', { ordered: false, maxRetransmits: 0 })); await pc.setLocalDescription(await pc.createOffer()); const s = await this.lengkap(pc); if (pc !== this.pc || pc.signalingState === 'closed') return; this.id = this.r.e + (++this.ulang); await this.r.sinyal(this.k, { j: 'tawar', d: this.r.e, k: this.e, n: this.id, s }); } catch (e) { console.warn('telepon:', e.message); } }
  async sinyal(teks) {
    if (teks === this.sah) return; this.sah = teks; let q; try { q = JSON.parse(teks); } catch { return; } if (q.d !== this.e || q.k !== this.r.e) return;   // sinyal dari sesi lama
    try { if (q.j === 'tawar') { const pc = this.baru(); if (!pc) return; pc.ondatachannel = x => this.pasang(x.channel); await pc.setRemoteDescription({ type: 'offer', sdp: q.s }); await pc.setLocalDescription(await pc.createAnswer()); const s = await this.lengkap(pc); if (pc !== this.pc) return; await this.r.sinyal(this.k, { j: 'jawab', d: this.r.e, k: this.e, n: q.n, s }); } else if (q.j === 'jawab' && q.n === this.id && this.pc?.signalingState === 'have-local-offer') await this.pc.setRemoteDescription({ type: 'answer', sdp: q.s }); } catch (e) { console.warn('sinyal:', e.message); }
  }
  detak() { const t = performance.now(); if (this.dc?.readyState === 'open' && !this.r.balapan) try { this.dc.send(new Uint8Array(1)); } catch { } if (!this.lancar && +this.k > this.r.aku && this.pc && t - this.mulaiT > 15000 && t - this.akhir > 6000 && this.ulang < 4 && this.r.pemain[this.k]?.o === 1) this.telepon(); }   // mencoba lagi paling banyak 4 kali
  kirim(b) { if (this.dc?.readyState !== 'open' || this.dc.bufferedAmount > 4000) return false; try { this.dc.send(b); return true; } catch { return false; } }
  tutup() { try { this.dc?.close(); this.pc?.close(); } catch { } this.dc = this.pc = null; }
}
