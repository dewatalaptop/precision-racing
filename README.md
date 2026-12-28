# Precision Racing
Balap mobil RC 4x4 skala 1/10 di browser. WebGL2 tanpa pustaka, tanpa build.
- `python -m http.server 5330` lalu buka http://localhost:5330
- `node tools/uji.js` fisika & pilot; `node tools/uji-ui.cjs` sentuh + balapan penuh; `node tools/foto.cjs menu,balap:12:1` foto; `node tools/laju.cjs 0` kecepatan GPU
- `python tools/aset.py` mengolah ulang aset dari assets/raw (Poly Haven, CC0: meadow_2, gravelly_sand, forrest_ground_01, rock_face_03)
- Logo & ikon: `python tools/merek.py <logo asli.png>` -> assets/merek, ikon/pr-*. Nama lama (Laterit) sengaja tetap dipakai untuk alamat, kunci localStorage, cache, dan koleksi Firestore supaya rekor pemain tidak hilang
- Rilis: naikkan `V` di sw.js
- Mobil touring: `node tools/bodi-aventador.mjs` -> assets/touring/bodi.bin. Dasar: [Lamborghini Aventador LP700-4 (untextured)](https://sketchfab.com/3d-models/lamborghini-aventador-lp700-4-untextured-44fd5d7d9b6246c0953e57cd6fb60588) karya Todarac, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Perubahan: logo, tulisan merek, dan velg asli dibuang; kit bodi lebar, sayap, lampu, dan stiker ditambahkan; disederhanakan.

## Kejar waktu & papan dunia
Hemat kuota: satu dokumen Firestore per trek berisi semua baris (maks. 300 pemain), disimpan di ponsel 10 menit (1 menit saat papan dibuka). `js/waktu.js` (rekaman hantu, sektor, medali), `js/kejar.js` (mode & layar papan), `js/awan.js` (login Google + Firestore). Bila fisika atau trek berubah sampai waktu lama tidak sebanding: naikkan `MUSIM` di `js/waktu.js`, tambah kelas baru di aturan Firestore, dan buat ulang hantu medali dengan `tools/hantu.mjs`. Uji: `tools/uji-kejar.cjs` (butuh emulator Firebase).
