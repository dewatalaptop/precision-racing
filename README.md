# Precision Racing
Balap mobil RC 4x4 skala 1/10 di browser. WebGL2 tanpa pustaka, tanpa build.
- `python -m http.server 5330` lalu buka http://localhost:5330
- `node tools/uji.js` fisika & pilot; `node tools/uji-ui.cjs` sentuh + balapan penuh; `node tools/foto.cjs menu,balap:12:1` foto; `node tools/laju.cjs 0` kecepatan GPU
- `python tools/aset.py` mengolah ulang aset dari assets/raw (Poly Haven, CC0: meadow_2, gravelly_sand, forrest_ground_01, rock_face_03)
- Logo & ikon: `python tools/merek.py <logo asli.png>` -> assets/merek, ikon/pr-*. Nama lama (Laterit) sengaja tetap dipakai untuk kunci localStorage, cache, dan koleksi Firestore supaya rekor pemain tidak hilang
- Mobil Agera RS & F1: `python tools/lembar-mobil.py` lalu `node tools/bodi-tekstur.mjs` -> assets/touring/{agera,f1}.{webp,bin}. Dasar: [Koenigsegg Agera RS](https://sketchfab.com/3d-models/koenigsegg-agera-rs-a30e098257254fcfa1323f2841e26d13) karya RongstadJ dan [Red Bull Racing (but with detached tyres)](https://sketchfab.com/3d-models/red-bull-racing-but-with-detached-tyres-949c8dca6fbe4b76a4739dda69ecf0c0) karya Jan Esch, keduanya [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Perubahan: semua logo merek dan sponsor dihapus, diganti tulisan Precision; disederhanakan; bayangan sela dipanggang. kit GT, helm, dan stiker dibuat sendiri. Bagian tembus pada .webp = cat, warnanya dihitung `pola()` di js/gl.js, jadi warna baru cukup ditambah di akhir CORAK (js/mobil.js). Hanya tampilan: fisika semua mobil touring sama
- Mobil Huayra R: `python tools/lembar-huayra.py` lalu `node --stack-size=60000 tools/bodi-tekstur.mjs huayra` -> assets/touring/huayra.{webp,bin}. Dasar: [Pagani Huaryra](https://sketchfab.com/3d-models/pagani-huaryra-9459144183d84434aabb592e540be03d) karya unleasharun, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Perubahan: logo merek dibuang, disederhanakan, bayangan sela dipanggang; corong atap, sirip hiu, sayap, spatbor, bibir, rok, difuser, dan livery versi R dibuat sendiri.
- Ford GT & 911 GT3 RS (v38): `python tools/lembar-balap.py` lalu `node --stack-size=60000 --max-old-space-size=4000 tools/bodi-tekstur.mjs fgt,gt3rs` -> assets/touring/{balap.webp,fgt.bin,gt3rs.bin}. Dasar: [Ford GT](https://sketchfab.com/3d-models/088be55d7d01465394350e989dd0e03c) karya nikhil123ghorpade dan [Porsche 911 C4S 2020 Aerokit](https://sketchfab.com/3d-models/ee69c474a1cc4085944cde4cb7ae87db) karya JK3Dstudio, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Perubahan: logo, pelat nomor, tulisan merek, kabin, dan sayap asli dibuang, disederhanakan, bayangan sela dipanggang; sayap, lubang kap, kisi spatbor, sirip, bibir, difuser, knalpot (GT3 RS), lampu & sayap (Ford GT), dan livery dibuat sendiri. Fisika sama dengan mobil Touring lain. Nomor CORAK di atas 31 dipetakan `nomorPapan` untuk papan dunia
- Antena + bendera touring: `modelAntena` (js/mobil.js), satu jaring bersama; letak & skala per mobil di `ant` pada CORAK, warna kain di `bendera`. Lihat hasil: `node tools/foto-mobil.cjs 0,4,5,11,17 abck`
- Trek Pantai, Kawah, Malam, Sakura (v39): `python tools/aset-suasana.py [pantai kawah malam sakura daun]` -> langit 360 derajat, cahaya, permukaan, `assets/tropis/daun.webp`. Awan dari foto langit CC0 Poly Haven; laut, gunung (peta tinggi 3D), kota, dan pohon latar dibuat sendiri. Pilihan baru di `js/trek.js`: `bukit`, `laut`, `air`, `malam` (tiang lampu `LAMPU`, lampu depan), `gugur` (kelopak), `jembatan`, `belerang`. Foto hasil: `node tools/foto-trek.cjs`
- Trek baru: isi `js/trek.js`, periksa dengan `TREK=<id> node tools/cek-trek.mjs`, uji-touring, uji-rumput, buat hantu medali, tambah kelas di aturan Firestore
- Rilis: naikkan `V` di sw.js
- Mobil touring: `node tools/bodi-aventador.mjs` -> assets/touring/bodi.bin. Dasar: [Lamborghini Aventador LP700-4 (untextured)](https://sketchfab.com/3d-models/lamborghini-aventador-lp700-4-untextured-44fd5d7d9b6246c0953e57cd6fb60588) karya Todarac, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Perubahan: logo, tulisan merek, dan velg asli dibuang; kit bodi lebar, sayap, lampu, dan stiker ditambahkan; disederhanakan.

## Kejar waktu & papan dunia
Hemat kuota: satu dokumen Firestore per trek berisi semua baris (maks. 300 pemain), disimpan di ponsel 10 menit (1 menit saat papan dibuka). `js/waktu.js` (rekaman hantu, sektor, medali), `js/kejar.js` (mode & layar papan), `js/awan.js` (login Google + Firestore). Bila fisika atau trek berubah sampai waktu lama tidak sebanding: naikkan `MUSIM` di `js/waktu.js`, tambah kelas baru di aturan Firestore, dan buat ulang hantu medali dengan `tools/hantu.mjs`. Uji: `tools/uji-kejar.cjs` (butuh emulator Firebase).

## Main bareng (v28)

Balapan 2 sampai 5 pemain, masing-masing di ponselnya. `js/bareng.js` (layar & aturan), `js/ruang.js` (jaringan), `js/paket.js` (isi pesan & tebakan gerak, bisa diuji di node).

- Posisi mobil dikirim langsung antar ponsel (WebRTC, 20x per detik, 30 bita). Bila tidak bisa, lewat Firebase Realtime Database (maks. 8x per detik, paling banyak 2 kiriman menunggu jawaban).
- Tiap ponsel menghitung mobilnya sendiri; mobil bisa saling ditembus. Jam semua ponsel disamakan ke jam server sebelum balapan.
- Aturan database ada di `../flytap-game-config/database.rules.json`. Ruang dihapus saat pemain terakhir keluar.
- Uji: `TREK=touring node tools/uji-paket.mjs`, `node tools/uji-bareng.cjs langsung|cadangan 3 nyata`, `node tools/uji-bareng-gangguan.cjs cadangan 3 nyata`, `node tools/uji-bareng-trek.cjs langsung 2 nyata`.

## Suara mobil

Tanpa rekaman dan tanpa unduhan: `js/mesin.js` menghitung bunyi motor, pinion, dan gardan dari jumlah gigi (truk 13/54 & 13:37, touring 35/78 & 2:1), lalu `js/suara.js` memutarnya sesuai putaran roda di fisika. Ada dua lapis: berbeban (gas) dan terbawa roda (lepas gas). Tambahannya servo, kerikil, karet terseret, dan ketukan sasis/bodi. Uji: `node tools/uji-suara.cjs <trek> keluaran.wav` merekam balapan auto-pilot.

## Mobil off-road dari model 3D (v36, Monster diganti v37)

Selain truk bawaan ada Buggy dan Monster, masing-masing tujuh warna (termasuk Surya Purnama). Dasarnya model [Remote Control Car](https://sketchfab.com/3d-models/ce6bf04b29f647f695216c0afc38515a) karya bims dan [[Monster Truck Game] Bootleg Bigfoot](https://sketchfab.com/3d-models/monster-truck-game-bootleg-bigfoot-33098ac994d7437f83c235033b849bc6) karya Rysky, keduanya CC BY 4.0, diubah: stiker merek asli dibuang, disederhanakan (`python tools/kelas-bigfoot.py`, lalu `node tools/bodi-tekstur.mjs buggy,monster` -> `assets/tanah/`), corak dan stiker Precision dibuat sendiri. Kredit wajib tetap tampil di menu dan di sini. Lengan, peredam, tapak ban, dan antena dibuat `js/tanah.js` supaya bergerak mengikuti suspensi. Fisika sama untuk semua mobil. Corak Surya Purnama (kuning neon, biru, bintang, matahari & bulan) ada di semua mobil: `surya()` di `js/gl.js`, letak per mobil `SR` di `js/mobil.js`. Bila .bin berubah, naikkan `?v=` di `js/tanah.js`. Foto: `TREK=sirkuit node tools/foto-mobil.cjs 5,11 abcdef`, `node tools/foto-tanah.cjs <folder>`.

## Papan sponsor

`js/sponsor.js`: sepuluh merek fiktif + papan milik game, logo digambar kode. Nama baru wajib dicari dulu di web supaya tidak sama dengan perusahaan sungguhan. Lihat hasil: `node tools/foto-papan.cjs <folder>`.

Nuvora Systems adalah sponsor utama: tiga layar LED besar (`LAYAR` di `js/dunia.js`) dan spanduk. Gambarnya dibuat `tools/papan-nuvora.cjs`; lihat di trek dengan `tools/foto-layar.cjs <folder>`.

## Setelan

Tanpa slider: nilai diubah lewat tombol − dan + (`penyetel` di `js/tata.js`) supaya menggulir tidak mengubah apa pun. Setelan yang tidak berpengaruh pada cara mengemudi yang dipilih disembunyikan. Uji: `node tools/uji-atur.cjs`, foto: `node tools/foto-atur.cjs <folder>`.

## Musik

Lagu tema "Apex Precision" dibuat dengan Gemini (28 Desember 2026), diolah `tools/olah-musik.py`, diputar `js/musik.js`: intro di menu, *drop* tepat di GO, 64 bar berulang selama balapan. Uji: `node tools/uji-musik.cjs`.

## Kelas Pemula dan Pro (v43)

`JENIS` di js/trek.js: `pemula` | `tanah` (Pro Off-road) | `touring` (Pro Touring). Pemula memakai lima sirkuit aspal yang sama dengan nama `ptouring, pkilat, pliuk, pmalam, psakura`, jadi rekor, medali, hantu, dan papannya terpisah dari Pro. Fisikanya di blok PEMULA js/fisika.js: lebih pelan, lebih lengket, tanpa bantuan kemudi.
Mobil: `python tools/lembar-jalan.py` lalu `node tools/bodi-tekstur.mjs civic|ft86|supra|model3` (bentuk di tools/jalan.mjs). Gambar kecil di menu: `node tools/foto-ikon.cjs`. Ikon garis: `js/ikon.js` + `<svg id="ikonS">` di index.html.
Dasar model, semuanya [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.id) dan dimodifikasi: [Honda Civic FC](https://sketchfab.com/3d-models/ff844e296f214e709c0d0691d031c68b) karya Aldios, [Toyota FT-86](https://sketchfab.com/3d-models/3a68c66a5e3a451cb78f90fef59becc7) karya RoninVR, [Toyota Supra](https://sketchfab.com/3d-models/2acd2a185dd44ad4b9f31c53ecba3bfc) karya BedoyaCamilo, [Tesla Model 3](https://sketchfab.com/3d-models/3a602469d7874d1397efa67182198705) karya wintrez.
