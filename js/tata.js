// Pengatur tombol: posisi & ukuran kiri/kanan/rem/gas digeser langsung di layar, disimpan terpisah untuk layar tegak dan mendatar.
// Simpanan CFG.tata[arah][tombol] = [x, y, skala]; x,y = titik tengah sebagai bagian layar.
const $ = i => document.getElementById(i), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ID = { l: 'tKiri', r: 'tKanan', b: 'tRem', g: 'tGas' }, NAMA = { l: 'Kiri', r: 'Kanan', b: 'Rem', g: 'Gas' };
const JEMPOL = { tegak: { l: [.13, .71, .9], r: [.35, .71, .9], b: [.65, .73, .9], g: [.86, .62, .85] }, datar: { l: [.09, .68, .95], r: [.25, .68, .95], b: [.76, .74, .95], g: [.92, .60, .95] } };
// penyetel − nilai +: pengganti slider, supaya menggulir halaman tidak pernah mengubah setelan
export function penyetel(id, nama, { min, max, jeda, awal, teks, baca, ubah }) {
  const w = $(id), v = document.createElement('output'), [k, t] = [['−', 'Kurangi', -1], ['+', 'Tambah', 1]].map(([s, n, a]) => { const b = document.createElement('button'); b.textContent = s; b.setAttribute('aria-label', `${n} ${nama.toLowerCase()}`); b.onclick = () => { ubah(clamp(+(Math.round(baca() / jeda + a) * jeda).toFixed(2), min, max)); segar(); }; return b; });
  const segar = () => { const n = baca(); v.textContent = teks(n); v.classList.toggle('beda', Math.abs(n - awal) > .001); k.disabled = n <= min + .001; t.disabled = n >= max - .001; }; w.replaceChildren(k, v, t); segar(); return segar;
}
export const arah = () => innerWidth < innerHeight ? 'tegak' : 'datar';
let CFG, simpan, dasar = {}, pilih = 'g', tiru = {}, segarkan = [];
export function siapTata(c, s, selesai) {
  CFG = c; simpan = s; if (typeof CFG.tata !== 'object' || !CFG.tata) CFG.tata = {};
  for (const k in ID) { const e = tiru[k] = $(ID[k]).cloneNode(true); e.id = 'c' + ID[k]; e.classList.remove('on'); $('tataP').append(e); let j = null; e.addEventListener('touchstart', q => q.preventDefault(), { passive: false });   // tanpa ini Chrome menganggap geseran cepat sebagai lemparan dan menelan ketukan berikutnya
    e.addEventListener('pointerdown', q => { q.preventDefault(); try { e.setPointerCapture(q.pointerId); } catch { } const r = e.getBoundingClientRect(); j = { id: q.pointerId, dx: r.left + r.width / 2 - q.clientX, dy: r.top + r.height / 2 - q.clientY }; pilih = k; tampilkan(); });
    e.addEventListener('pointermove', q => { if (j?.id !== q.pointerId) return; const t = milik(); t[k][0] = (q.clientX + j.dx) / innerWidth; t[k][1] = (q.clientY + j.dy) / innerHeight; tampilkan(); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { if (j) { j = null; simpan(); } }); }
  const persen = n => Math.round(n * 100) + '%'; segarkan = [penyetel('uUkur', 'Ukuran tombol', { min: .6, max: 1.7, jeda: .1, awal: 1, teks: persen, baca: () => { const t = CFG.tata[arah()]; return sah(t) ? t[pilih][2] : 1; }, ubah: n => { milik()[pilih][2] = n; tampilkan(); simpan(); } }), penyetel('uTembus', 'Kejelasan tombol', { min: .2, max: 1, jeda: .1, awal: 1, teks: persen, baca: () => +CFG.tembus || 1, ubah: n => { CFG.tembus = n; tampilkan(); simpan(); } })];
  $('uSama').onclick = () => { const t = milik(), s = t[pilih][2]; for (const k in t) t[k][2] = s; tampilkan(); simpan(); };
  $('uBawaan').onclick = () => { delete CFG.tata[arah()]; tampilkan(); simpan(); }; $('uJempol').onclick = () => { CFG.tata[arah()] = JSON.parse(JSON.stringify(JEMPOL[arah()])); tampilkan(); simpan(); }; $('uSelesai').onclick = selesai;
}
const sah = t => t && Object.keys(ID).every(k => Array.isArray(t[k]) && t[k].length === 3 && t[k].every(Number.isFinite));
function ukurDasar() { dasar = {}; for (const k in ID) $(ID[k]).removeAttribute('style'); for (const k in ID) { const r = $(ID[k]).getBoundingClientRect(); dasar[k] = [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; } }
// susunan yang sedang diubah; pertama kali disalin dari letak bawaan
function milik() { const a = arah(); if (!sah(CFG.tata[a])) CFG.tata[a] = Object.fromEntries(Object.keys(ID).map(k => [k, [dasar[k][0] / innerWidth, dasar[k][1] / innerHeight, 1]])); return CFG.tata[a]; }
const letak = (e, k, t) => { const s = clamp(t[2], .55, 1.7), w = dasar[k][2] * s, h = dasar[k][3] * s, W = innerWidth, H = innerHeight; e.style.cssText = `position:fixed;margin:0;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;left:${(clamp(t[0] * W, w / 2 + 2, W - w / 2 - 2) - w / 2).toFixed(1)}px;top:${(clamp(t[1] * H, h / 2 + 2, H - h / 2 - 2) - h / 2).toFixed(1)}px;--ik:${clamp(s, .7, 1.4).toFixed(2)}`; };
export function pasangTata() { if (!CFG) return; document.body.style.setProperty('--tembus', clamp(+CFG.tembus || 1, .2, 1)); ukurDasar(); const t = CFG.tata[arah()]; if (sah(t) && dasar.g[2]) for (const k in ID) letak($(ID[k]), k, t[k]); }
export function tampilkan() { pasangTata(); if (!dasar.g[2]) return; const t = CFG.tata[arah()], ada = sah(t); for (const k in ID) { letak(tiru[k], k, ada ? t[k] : [dasar[k][0] / innerWidth, dasar[k][1] / innerHeight, 1]); tiru[k].classList.toggle('pilih', k === pilih); }
  $('uNama').textContent = `Ukuran tombol ${NAMA[pilih]}`; segarkan.forEach(f => f()); }
