# Hosting Lumi AI

Rilis uji 2.2.0 pada 17 Desember 2026 memakai empat proyek ChatGPT Sites di Cloudflare. Hanya penghubung perangkat yang publik. Web, backend utama dan layanan model tetap privat. Masuk dengan akun pemilik proyek untuk membuka situs. Alamat di bawah tidak memberi hak akses kepada orang lain.

| Komponen | Lokasi produksi | Fungsi |
|---|---|---|
| Web dan PWA | [Buka Lumi AI](https://lumi-belajar-paulus0612.vinc-9215.chatgpt.site) | React, klip Indonesia, izin sesi, karakter, cache aplikasi dan penerusan permintaan API |
| Backend | [Status API](https://lumi-api-paulus0612.vinc-9215.chatgpt.site/api/health) | Worker layanan materi, koneksi model dan operasi cadangan |
| Model | [Status model](https://lumi-model-paulus0612.vinc-9215.chatgpt.site/api/health) | Worker penyedia model 1-NN serta klasifikasi untuk pengujian |
| Penghubung perangkat | [Status penghubung publik](https://lumi-device-paulus0612.vinc-9215.chatgpt.site/api/health) | APK dan EXE mengambil model dan menukar kode sekali pakai untuk sinkronisasi |
| Database | Cloudflare D1, binding `DB` milik proyek API, tabel `lesson_progress` dan `device_links` | Penyimpanan terpisah tanpa URL database publik. Akses melalui backend |

Cek [rantai layanan dari web](https://lumi-belajar-paulus0612.vinc-9215.chatgpt.site/api/health). Nilai `ok` dan `database` harus benar. `samples` menunjukkan jumlah vektor pada model aktif. Endpoint `/api/model` menyajikan artefak untuk inferensi di perangkat. Rute `POST /api/predict` pada layanan model dan API hanya untuk pengujian dengan kalimat sintetis. Aplikasi tidak meneruskan ucapan pengguna ke rute tersebut.

## Menggunakan web dan PWA

Unduhan privat tersedia di **Pendamping → Unduh versi 2.2.0** atau melalui [APK Android](https://lumi-belajar-paulus0612.vinc-9215.chatgpt.site/unduh/Lumi-AI-Android.apk) dan [EXE Windows](https://lumi-belajar-paulus0612.vinc-9215.chatgpt.site/unduh/Lumi-AI-Windows.exe). Baca [panduan paket dan prasyarat build](../apps/README.md). Pengunduhan membutuhkan akun pemilik situs. Menjalankan aplikasi lokal tidak memerlukan akun tersebut.

1. Buka web melalui HTTPS dengan akun pemilik. Jika tersedia, pilih pemasangan aplikasi di menu peramban. Web dan PWA memakai alamat serta antarmuka yang sama.
2. Pilih **Mulai Belajar**. Pendamping dapat mengaktifkan pratinjau kamera depan, lalu memberikan izin mikrofon per sesi. Izinkan mikrofon juga pada permintaan sistem. Peramban yang tidak mendukung pengenalan ucapan masih bisa memakai gambar dan teks.
3. Setelah bunyi pendek, sebut nama panggilan satu kata atau katakan “lewati”. Saat **Giliranmu bicara!**, coba “ngobrol”, “aku senang”, “ayo melompat”, “ganti ke Miko”, “suara robot”, “apa itu gajah”, “belajar buah” dan “keluar”. Nama dapat dikoreksi dengan “panggil aku Davi” dan dihapus saat keluar.
4. Buka [Pendamping → Hubungkan perangkat](https://lumi-belajar-paulus0612.vinc-9215.chatgpt.site/#perangkat) dan tekan **Buat kode**. Pada APK atau EXE, buka **Pendamping** menggunakan PIN lokal. Masukkan kode dan pilih **Hubungkan dan gabungkan progres**. Gunakan kode baru untuk setiap perangkat. Periksa status **Tersinkron** di semua aplikasi. Jika web masih menampilkan versi lama, tutup semua tab dan PWA Lumi lalu buka lagi.
5. Tanpa perangkat terhubung, di **Pendamping → Cadangan akun**, **Simpan** mengganti cadangan dengan progres lokal setelah konfirmasi. **Pulihkan** menggabungkan kata dari cadangan dengan progres lokal. **Hapus cadangan** juga mencabut seluruh izin perangkat dan kode aktif. **Hapus progres** hanya menghapus data lokal setelah koneksi dilepas.

## Data dan akses

Progres tersimpan di perangkat secara default. Cadangan opsional berisi satu bilangan dengan 30 penanda kata, terhubung ke hash ID akun pemilik web. Pemetaan bit ada di `frontend/src/progress.mjs`. Tidak ada nama anak, audio, video atau teks ucapan di tabel. Bila satu akun dipakai bersama, semua penggunanya berbagi cadangan yang sama. Layanan pengenalan suara peramban dapat memproses audio secara daring. Aplikasi tidak merekam kamera.

Saat aplikasi dibuka, web dan kedua paket mengambil artefak model dari layanan yang sama. Hanya artefak untuk klasifikasi serta status layanan yang dapat dibaca lewat penghubung tanpa pemasangan. Penghubung menyediakan GET `/api/model` dan `/api/health` serta POST `/api/device/pair`, `/api/device/sync` dan `/api/device/unlink`. Aplikasi mengirimkan kode atau izin perangkat dalam badan POST. Penghubung membatasi origin peramban ke `https://appassets.androidplatform.net` dan `http://127.0.0.1:28765`. Backend memeriksa izin secara terpisah.

Rute web privat `/api/devices` memerlukan akun aktif untuk melihat jumlah perangkat, menerbitkan satu kode selama lima menit atau mencabut semua koneksi. Kode hanya bisa ditukar sekali. Izin perangkat berlaku 90 hari. D1 menyimpan hash kode atau izin, hash akun, jenis dan waktu kedaluwarsa. Aplikasi menyimpan izin perangkat terenkripsi di IndexedDB dengan kunci lokal. Menghapus data aplikasi menghilangkan akses lokal. Gunakan **Cabut semua akses** di web bila perangkat hilang.

Ketika ada perangkat terhubung, sinkronisasi menggabungkan penanda kata tanpa menimpa progres perangkat lain. Aplikasi mencoba sinkronisasi saat mulai, saat kata baru tersimpan, saat kembali aktif atau tersambung ke internet, serta setiap menit selama terlihat. Pengguna dapat menekan **Sinkronkan sekarang**. Jika perangkat belum dipasangkan, aplikasi Android dan Windows tetap menyimpan progres lokal.

Web dan penghubung meneruskan permintaan yang diizinkan ke API. API mengambil artefak atau status dari layanan model. Masing-masing koneksi antarlayanan menggunakan `SERVICE_ORIGIN` berisi origin tujuan dan `SERVICE_TOKEN` berupa rahasia server Sites yang hanya berlaku untuk layanan tujuan. Jangan menaruh token di repositori, variabel `VITE_*` atau JavaScript browser. Bila alamat atau token tujuan berubah, perbarui variabel produksi pemanggil lalu terbitkan ulang pemanggil. Pertahankan akses privat API dan model.

## Pemeliharaan

Sumber layanan ada di `deploy/`. FastAPI dalam `backend/` tetap tersedia untuk demo lokal. Hosting menjalankan Worker JavaScript agar model dan API dapat dirilis secara independen. Mode demo FastAPI tidak menampilkan kontrol akun. Mode `packaged` dipakai oleh APK dan EXE untuk mengakses penghubung.

| Komponen | Identitas proyek Sites | Sumber |
|---|---|---|
| Web | `appgprj_6b23831fd8c48191b9e227c772be5341` | `frontend/`, `deploy/web.mjs`, `deploy/build-web.mjs` |
| Penghubung | `appgprj_6b238cf1c18c819197f6b0b54a1814d3` | `deploy/gateway.mjs` |
| API | `appgprj_6b238309a1408191b2b7eeb0fff3e43e` | `deploy/api.mjs`, `deploy/drizzle/` |
| Model | `appgprj_6b2382e8d64c819182dced394a0a9621` | `model-ai/artifacts/intent.json`, `frontend/src/intent.mjs`, `deploy/model.mjs` |

Setelah membuka checkout keempat proyek Sites yang sudah ada di `.hosting/model`, `.hosting/api`, `.hosting/gateway`, dan `.hosting/web`, gunakan perintah berikut dari akar repositori. Folder `.hosting/` diabaikan Git proyek utama. Jangan menimpa perubahan checkout yang belum diselaraskan.

```powershell
python model-ai/train.py
npm.cmd --prefix frontend test
npm.cmd --prefix frontend run build
python -m unittest tests.test_api
python -m tests.browser
python apps/build.py
python -m tests.packages
node deploy/prepare.mjs model
node deploy/prepare.mjs api
node deploy/prepare.mjs gateway
node deploy/prepare.mjs web
```

Perintah prepare hanya menyiapkan sumber untuk checkout terkait. Publikasikan melalui Sites dengan urutan model, API, penghubung, kemudian web. Model, penghubung dan API memakai starter Worker ESM, web memakai build Vite mode `hosted`. Tambahkan migrasi berurutan di `deploy/drizzle` jika skema berubah. Situs menerapkan migrasi saat publikasi API. Periksa status dan uji ulang setiap komponen setelah penerbitan. Perubahan lokal atau push GitHub saja tidak menerbitkan versi Sites.
