// Rilis kode: naikkan V dan samakan dengan VERSI di js/main.js. Bila isi folder assets/ berubah, naikkan juga A.
// Kode diambil 'no-cache' karena GitHub Pages memberi max-age 10 menit; aset disimpan terpisah supaya tidak diunduh ulang tiap rilis.
const V = 'laterit-20', A = 'laterit-aset-1', F = ['./', 'index.html', 'gaya.css', 'manifest.webmanifest', ...['main', 'dunia', 'fisika', 'lawan', 'bentuk', 'mobil', 'sirkuit', 'gl', 'suara', 'tombol', 'trek', 'flora', 'satwa', 'touring', 'tata', 'waktu', 'medali', 'kejar', 'awan'].map(f => `js/${f}.js`)];
const FA = [...['cahaya.json', 'langit.webp', 'env.webp', 'tanah.webp', 'tanah_n.jpg', 'rumput.webp', 'rumput_n.jpg', 'batu.webp', 'huruf/saira-600.woff2', 'huruf/saira-800.woff2'].map(f => 'assets/' + f), 'assets/merek/logo.webp', 'ikon/pr-192.png'], aset = u => /\/(assets|ikon)\//.test(u);
let lama = false;
addEventListener('install', e => { skipWaiting(); e.waitUntil(Promise.all([caches.open(V).then(c => c.addAll(F.map(f => new Request(f, { cache: 'no-cache' })))), caches.open(A).then(c => Promise.all(FA.map(async f => { if (await c.match(f)) return; const r = await caches.match(f) || await fetch(f); if (!r.ok) throw new Error(f); await c.put(f, r); })))])); });
addEventListener('activate', e => e.waitUntil((async () => {
  const k = (await caches.keys()).filter(x => x !== V && x !== A && x.startsWith('laterit-')), a = await caches.open(A); lama = k.some(x => /^laterit-\d$/.test(x));
  for (const x of k) { const c = await caches.open(x); for (const q of await c.keys()) if (aset(q.url) && !await a.match(q)) await a.put(q, await c.match(q)); await caches.delete(x); }   // aset trek yang sudah diunduh ikut pindah
  await clients.claim(); if (lama) for (const c of await clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => { });   // versi <= 9 belum bisa memuat ulang sendiri
})()));
const simpan = (n, q, r) => { if (r.ok && r.status === 200) { const c = r.clone(); caches.open(n).then(x => x.put(q, c)).catch(() => { }); } return r; };
addEventListener('fetch', e => { const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return; e.respondWith(aset(q.url) ? caches.match(q).then(r => r || fetch(q).then(r => simpan(A, q, r))) : fetch(q.url, { cache: 'no-cache' }).then(r => simpan(V, q, r)).catch(() => caches.match(q, { ignoreSearch: true }))); });
