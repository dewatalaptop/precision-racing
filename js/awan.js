// Papan waktu dunia: login Google + Firestore (proyek flytap-ca3ee, sama dengan Dolan Aviary). Kode Firebase baru diunduh saat dibutuhkan.
// HEMAT KUOTA: satu dokumen per trek, laterit/{kelas} = { p: { uid: { t: ms terbaik, a, b: sektor 1 & 2, m: mobil, n: nama, h: tanggal*1e6 + ms hari ini } } }.
// Papan, peringkat, papan harian, dan pencarian lawan semuanya dihitung di ponsel dari SATU baca itu, lalu disimpan di ponsel. Hantu dibaca sekali lalu disimpan.
import { KELAS } from './waktu.js';
const SDK = 'https://www.gstatic.com/firebasejs/9.23.0/', EMU = location.hostname === 'localhost' && new URLSearchParams(location.search).has('emu');
let F, A, app, db, auth, janji, janjiA; const pendengar = []; export let pemain = null;   // { uid, nama, sebut }
const teks = s => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim();
export const bersihNama = teks, saatPemain = f => pendengar.push(f), siapMasuk = () => !!auth, tanggal = () => new Date(Date.now() + 252e5).toISOString().slice(0, 10);   // hari berganti pukul 00.00 WIB
const kabari = () => pendengar.forEach(f => f(pemain));
export const siap = () => janji ||= (async () => { const [a, f] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-firestore-lite.js')]); F = f; app = a.initializeApp({ apiKey: 'AIzaSyDH6cBMyBCNdzG_tdJNs28AZZIm8HnO8l4', authDomain: 'flytap-ca3ee.firebaseapp.com', projectId: 'flytap-ca3ee', messagingSenderId: '690738199480', appId: '1:690738199480:web:b1b442690440db79016d4d' }); db = F.getFirestore(app); if (EMU) F.connectFirestoreEmulator(db, '127.0.0.1', 8080); })().catch(e => { janji = null; throw e; });
export const siapAkun = () => janjiA ||= (async () => { await siap(); A = await import(SDK + 'firebase-auth.js'); auth = A.getAuth(app); if (EMU) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); window.__awan = { A, F, auth, db }; }
  await new Promise(ok => A.onAuthStateChanged(auth, async u => { if (!u) pemain = null; else { let nama = namaLokal(u.uid); if (!nama) try { nama = (await mentah(KELAS, 6e5))[u.uid]?.n || ''; } catch { } if (auth.currentUser?.uid !== u.uid) return; pemain = { uid: u.uid, nama, sebut: teks((u.displayName || '').split(' ')[0]) }; } kabari(); ok(); })); })().catch(e => { janjiA = null; throw e; });
// aplikasi Android: Google menolak login dari dalam aplikasi, jadi login dilakukan di Chrome (masuk-hp.html) lalu tanda buktinya dibawa pulang
if (window.Hp) { window.hpMasuk = async () => { const t = Hp.ambilToken(); if (!t) return; try { await siapAkun(); await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(t)); } catch (e) { console.error('masuk', e.code || e.message); } }; window.hpMasuk(); }
export async function masuk() { if (window.Hp) { Hp.masuk(); return 'Lanjutkan login di Chrome, lalu kembali ke sini.'; } try { const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); await A.signInWithPopup(auth, p); return ''; } catch (e) { const k = e.code || ''; if (/popup-closed|cancelled-popup/.test(k)) return 'Login dibatalkan.'; if (/popup-blocked/.test(k)) return 'Jendela login diblokir browser. Izinkan pop-up lalu coba lagi.'; if (/network/.test(k)) return 'Tidak ada koneksi internet.'; return `Login gagal (${k || 'tidak dikenal'}). Buka halaman ini langsung di Chrome atau Safari, lalu coba lagi.`; } }
export const keluar = () => A.signOut(auth);
export const kuota = { baca: 0, tulis: 0 };   // dipakai uji & pemantauan
const PENUH = 300, SEMENIT = 6e4, rP = k => F.doc(db, 'laterit', k), rG = (k, u) => F.doc(db, 'laterit', k, 'hantu', u), hariK = () => +tanggal().replace(/-/g, '') * 1e6;
const lokal = { ambil(k) { try { return JSON.parse(localStorage.getItem('laterit.' + k)); } catch { return null; } }, simpan(k, v) { try { localStorage.setItem('laterit.' + k, JSON.stringify(v)); } catch { } } };
const namaLokal = u => { const n = lokal.ambil('nama'); return n?.u === u ? n.n : ''; }, singgah = new Map(), jalan = new Map();
const taruh = (k, p) => { const v = { w: Date.now(), p }; singgah.set(k, v); lokal.simpan('papan.' + k, v); return p; };
// isi papan satu trek; hanya bertanya ke server bila simpanan lebih tua dari `umur`. Tanpa internet memakai simpanan lama.
function mentah(k, umur = 10 * SEMENIT) {
  const v = singgah.get(k) || lokal.ambil('papan.' + k), u = v ? Date.now() - v.w : 1e12; if (v && u >= 0 && u < umur) { singgah.set(k, v); return Promise.resolve(v.p); } if (jalan.has(k)) return jalan.get(k);
  const j = (async () => { try { await siap(); kuota.baca++; return taruh(k, (await F.getDoc(rP(k))).data()?.p || {}); } catch (e) { if (v) return v.p; throw e; } finally { jalan.delete(k); } })(); jalan.set(k, j); return j;
}
const orang = (uid, e) => ({ uid, nama: e.n, ms: e.t, s: [e.a, e.b, e.t - e.a - e.b], mobil: e.m }), urut = p => Object.entries(p).map(([u, e]) => orang(u, e)).sort((a, b) => a.ms - b.ms);
export async function papan(kelas, hari, umur = SEMENIT) { const p = await mentah(kelas, umur), h = hariK(); return (hari ? Object.entries(p).filter(([, e]) => e.h >= h && e.h < h + 1e6).map(([u, e]) => ({ ...orang(u, e), ms: e.h - h })).sort((a, b) => a.ms - b.ms) : urut(p)).slice(0, 100); }
export async function peringkat(kelas, ms) { return urut(await mentah(kelas)).filter(q => q.uid !== pemain?.uid && q.ms < ms).length + 1; }
export async function rival(kelas, ms) { return urut(await mentah(kelas)).filter(q => q.uid !== pemain?.uid && (!ms || q.ms < ms)).pop() || null; }
export async function satu(kelas, uid, paksa) { let e = (await mentah(kelas))[uid]; if (!e && paksa) e = (await mentah(kelas, SEMENIT))[uid]; return e ? orang(uid, e) : null; }
// rekaman hantu tidak pernah berubah untuk waktu yang sama: simpan 10 terakhir di ponsel
export async function hantu(kelas, uid, ms) { const S = lokal.ambil('hantuLain') || [], c = `${kelas}|${uid}|${ms}`, i = S.findIndex(q => q[0] === c); if (i >= 0) return { ms, d: S[i][1] }; await siap(); kuota.baca++; const g = (await F.getDoc(rG(kelas, uid))).data(); if (g?.ms === ms) { S.unshift([c, g.d]); lokal.simpan('hantuLain', S.slice(0, 10)); } return g || null; }
// satu tulisan memuat rekor + waktu hari ini; hantu ikut hanya bila rekornya baru
export async function kirim({ kelas = KELAS, ms, s, mobil, d, hariMs }, ulang) {
  await siapAkun(); const u = pemain?.uid; if (!pemain?.nama) return null; const p = await mentah(kelas), e = p[u], h = hariK(), baru = !!d && (!e || ms < e.t), hr = Math.min(hariMs || 1e6, e?.h >= h && e.h < h + 1e6 ? e.h - h : 1e6), n = { ...(baru || !e ? { t: ms, a: s[0], b: s[1], m: mobil } : { t: e.t, a: e.a, b: e.b, m: e.m }), n: pemain.nama }; if (!baru && !e) return null; if (hr < 1e6 && hr >= n.t) n.h = h + hr; else if (e?.h) n.h = e.h;
  if (!baru && n.h === e.h && n.n === e.n) return { baru: false }; const isi = { p: { [u]: n } }, L = urut(p); let buang; if (!e && L.length >= PENUH) { buang = L[L.length - 1]; if (buang.ms <= ms) return { penuh: true }; isi.p[buang.uid] = F.deleteField(); isi.x = buang.uid; }
  const b = F.writeBatch(db); b.set(rP(kelas), isi, { merge: true }); if (baru) b.set(rG(kelas, u), { ms, d }); try { await b.commit(); } catch (x) { if (ulang || x.code !== 'permission-denied') throw x; await mentah(kelas, 0); return kirim({ kelas, ms, s, mobil, d, hariMs }, true); }
  kuota.tulis += baru ? 2 : 1; const q = { ...p, [u]: n }; if (buang) delete q[buang.uid]; const w = singgah.get(kelas)?.w; taruh(kelas, q); if (w) singgah.get(kelas).w = w; return { baru };
}
const punyaku = async semua => { const o = []; for (const k of semua) { const p = await mentah(k); if (p[pemain.uid]) o.push([k, p]); } return o; };
export async function simpanNama(n, semua) { n = teks(n); if (n.length < 2) throw new Error('Nama minimal 2 huruf.'); if (pemain.nama && pemain.nama !== n) for (const [k, p] of await punyaku(semua)) { const e = { ...p[pemain.uid], n }; await F.setDoc(rP(k), { p: { [pemain.uid]: e } }, { merge: true }); kuota.tulis++; taruh(k, { ...p, [pemain.uid]: e }); } lokal.simpan('nama', { u: pemain.uid, n }); pemain = { ...pemain, nama: n }; kabari(); }
export async function hapusSemua(semua) { for (const [k, p] of await punyaku(semua)) { const b = F.writeBatch(db); b.set(rP(k), { p: { [pemain.uid]: F.deleteField() } }, { merge: true }); b.delete(rG(k, pemain.uid)); await b.commit(); kuota.tulis += 2; const q = { ...p }; delete q[pemain.uid]; taruh(k, q); } lokal.simpan('nama', null); pemain = { ...pemain, nama: '' }; }
