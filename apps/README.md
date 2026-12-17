# Aplikasi Lumi AI

Kedua paket uji 2.2.0 memakai React dan 315 klip Indonesia yang disertakan. Saat dibuka dengan internet, aplikasi mengambil model perintah lewat backend. Klasifikasi berjalan di perangkat dan tetap dapat memakai model bawaan saat luring. Pilihan suara dan PIN pendamping tetap di perangkat. Anak tidak perlu masuk ke akun.

## Menyambungkan aplikasi

1. Masuk ke [web privat Lumi AI](https://lumi-belajar-paulus0612.vinc-9215.chatgpt.site/#perangkat) memakai akun pendamping yang berhak mengakses situs. Di **Pendamping → Hubungkan perangkat**, tekan **Buat kode**.
2. Di APK atau EXE buka **Pendamping**, buat atau masukkan PIN lokal enam angka, masukkan kode dari web, lalu pilih **Hubungkan dan gabungkan progres**. Jangan bagikan kode. Kode berlaku sekali selama lima menit. Membuat kode baru membatalkan kode lama yang belum dipakai.
3. Periksa tulisan **Tersinkron** dan waktu terakhir. Ulangi dari langkah pertama untuk perangkat lain. **Sinkronkan sekarang** bisa dipakai untuk segera memeriksa model dan progres. Jika jaringan putus, lanjutkan latihan dan buka kembali aplikasi saat daring.
4. Izin berlaku 90 hari. Pilih **Lepas perangkat** di aplikasi untuk memutus koneksinya, atau **Cabut semua akses** di web. **Hapus cadangan** di web menghapus progres di D1 sekaligus mencabut semua izin. Progres lokal tetap ada hingga dihapus di perangkat.

Semua perangkat satu akun menggabungkan kata yang berhasil dicocokkan. Gunakan satu akun untuk satu kumpulan progres. Tanpa pemasangan, progres tetap lokal. Lihat [arsitektur dan data yang disimpan](../docs/HOSTING.md).

## Menjalankan

- **Android** — instal `releases/Lumi-AI-Android.apk` pada Android 8 atau lebih baru dengan Android System WebView yang mutakhir. Paket uji bertanda tangan lokal, belum dirilis di Play Store. Aplikasi memakai pengenal suara Android dan sintesis suara perangkat untuk nama. Beri izin mikrofon ketika diminta. Kamera hanya diperlukan untuk pratinjau opsional.
- **Windows** — buka `releases/Lumi-AI-Windows.exe`. EXE portabel ini belum ditandatangani penerbit. Gunakan Windows 10 atau 11 dengan .NET Framework 4.8 dan Chrome atau Edge. Berkas menyajikan aplikasi dari memori melalui `127.0.0.1:28765` dalam jendela aplikasi peramban. Profil khusus berada di `%LOCALAPPDATA%\LumiAI\Browser`. Gunakan satu jendela pada satu waktu. Tidak perlu memasang Python atau Node untuk menjalankan EXE.

Pendamping bisa membuka **Pendamping** pertama kali untuk membuat PIN enam angka. PIN diperlukan saat membuka pengaturan pendamping berikutnya dan bisa diganti di dalam menu. Ini adalah pembatas akses lokal. Menghapus penyimpanan aplikasi juga menghapus PIN, preferensi dan progres lokal. Nama panggilan hanya berlaku selama sesi.

Pilih **Mulai Belajar** dan berikan persetujuan per sesi. Setelah bunyi pendek, jawab pertanyaan nama dengan satu kata, misalnya “Davin”, atau katakan “lewati”. Gunakan “panggil aku Davi” untuk mengoreksi. Anak kemudian dapat memilih teman dan bercakap-cakap dengan suara. Pengenal suara dapat memerlukan koneksi internet. Jika layanan tidak tersedia, gunakan gambar atau teks.

## Build ulang di Windows

Gunakan Python 3.12, Node.js 22.13+ atau 24, compiler .NET Framework `csc.exe`, JDK dengan `javac`, `jar`, `keytool`, Android Platform 36 dan Build Tools 36. Tentukan lokasi SDK sesuai instalasi. Tanpa variabel ini, skrip memakai `.hosting/sdk/android-36/android.jar` dan `.hosting/sdk/android-16` dari ekstraksi paket resmi Google di mesin build.

```powershell
$env:LUMI_ANDROID_JAR = "$env:LOCALAPPDATA\Android\Sdk\platforms\android-36\android.jar"
$env:LUMI_BUILD_TOOLS = "$env:LOCALAPPDATA\Android\Sdk\build-tools\36.0.0"
npm.cmd --prefix frontend ci
python model-ai/train.py
python apps/build.py
python -m tests.packages
```

Untuk satu platform gunakan `python apps/build.py windows` atau `python apps/build.py android`. Pengujian kedua paket memerlukan dependensi pengujian dan Chromium Playwright sesuai README utama. Hasil build diletakkan di `releases/` dan diabaikan Git. Kunci uji Android dibuat satu kali di `.hosting/lumi-test.keystore` agar build selanjutnya dapat dipasang sebagai pembaruan. Gunakan kunci rilis terpisah untuk distribusi resmi.

Build dua platform menyalin paket dan `SHA256SUMS.txt` ke `releases/v2.2.0/`. Untuk memeriksa unduhan, jalankan `Get-FileHash -Algorithm SHA256 releases/Lumi-AI-*` dan bandingkan dengan [daftar SHA-256](https://lumi-belajar-paulus0612.vinc-9215.chatgpt.site/unduh/SHA256SUMS.txt). Jalankan build lengkap sebelum menerbitkan kedua paket.

Tes otomatis membandingkan aset APK dan EXE, mencoba PIN pada server lokal EXE dan menyimulasikan jembatan pengenal suara Android. Periksa izin mikrofon, kamera, layanan pengucapan nama dan pergantian giliran secara langsung sebelum uji dengan anak.
