# Lumi AI • Belajar bicara bersama

Aplikasi web dan PWA berbahasa Indonesia untuk latihan kosakata bersama pendamping. Anak bercakap-cakap bergiliran dengan Lumi si kelinci, Bimo si beruang, atau Miko si kucing dalam tampilan seperti panggilan video. Tidak memerlukan API key. Mulai dengan orang dewasa sebagai penguji.

## Coba di Windows

1. Ekstrak seluruh ZIP ke folder biasa. Pasang Python 3.12 jika belum tersedia.
2. Buka folder Lumi-AI. Klik dua kali **Mulai-Demo.cmd** atau ketik `python demo.py` di PowerShell. Peramban akan membuka http://127.0.0.1:8765/ secara otomatis. Biarkan terminal terbuka. Demo memakai build React dari frontend/dist dan pustaka bawaan Python.
3. Ketuk teman untuk mendengar sapaan, atau langsung pilih **Mulai Belajar** bersama Lumi. Pendamping membaca pemberitahuan dan memilih apakah mengizinkan mikrofon untuk sesi ini. Jika setuju, izinkan juga di peramban saat diminta.
4. Tunggu **Giliranmu bicara!** lalu ucapkan “aku mau belajar hewan”, “buah”, atau “warna”. Sebut gambar yang muncul. Saat ditanya “Kamu suka …?”, jawab “suka”, “tidak suka”, atau “belum tahu”. Karakter menanggapi dan lanjut sendiri. Lima gambar menyelesaikan sesi.
5. Anak dapat mengatakan “bantu aku”, “ulangi”, “lanjut”, “ganti ke warna”, atau “keluar”. Tombol **Bisukan**, **Ulangi**, **Bantuan**, **Pilihan**, dan **Keluar** tersedia selama latihan. Tanpa mikrofon, gunakan gambar atau teks dan tombol **Lanjut**.
6. Buka **Pendamping** untuk mengatur mode rumah atau TK, obrolan lanjutan, kamera, batas waktu 3, 5 atau 10 menit dan progres. Tekan Ctrl+C di terminal untuk mematikan server.

Jika port dipakai, tutup demo sebelumnya atau ganti 8765 di dua tempat dalam demo.py. Gunakan localhost dan jangan membuka index.html langsung. Di Linux/macOS jalankan python3 demo.py.

## Suara dan aplikasi terpasang

Pilih karakter, lalu buka **Suara** (ikon pengeras suara). Coba **Ceria**, **Hangat**, **Lincah**, atau **Lembut** dan tekan **Dengar suara**. Keempat gaya mengubah nada dan tempo suara dasar yang sama. Bila perangkat menyediakan suara Indonesia lain, pilih dari daftar. Pengaturan ini disimpan per karakter. Suara bawaan memakai klip lokal.

Web dan PWA menggunakan tampilan yang sama. Buka versi produksi di localhost atau situs HTTPS, lalu pilih pemasangan aplikasi dari menu peramban bila tersedia. Untuk ponsel, gunakan alamat HTTPS yang dapat dijangkau ponsel. Alamat 127.0.0.1 menunjuk ke perangkat yang sedang digunakan. Setelah cache siap, gambar dan klip bawaan bisa dipakai luring. Pengenalan ucapan memerlukan dukungan peramban dan mungkin koneksi internet. Periksa izin situs, volume dan jaringan jika mengalami masalah.

## Web dengan backend FastAPI

Klik **Jalankan.cmd** di Windows. Cara manual dari akar proyek dengan Python 3.12 dalam virtual environment aktif dan akses internet untuk instalasi awal:

```sh
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Buka http://127.0.0.1:8000/ dan http://127.0.0.1:8000/docs. Alternatif Docker:

```sh
docker build -t lumi-local .
docker run --rm -p 127.0.0.1:8000:8000 lumi-local
```

Demo dan FastAPI memakai UI yang sama. FastAPI juga menyediakan pemeriksaan kesehatan dan endpoint klasifikasi pengujian. Jangan membuka server pengembangan ke internet.

## Mengembangkan frontend React

Hasil build sudah tersedia di frontend/dist. Gunakan Node.js 22.12+ atau 24 untuk mengedit dan membangun ulang. Mulai FastAPI dari akar proyek di terminal pertama dengan Jalankan.cmd. Di terminal kedua, dari folder Lumi-AI jalankan perintah berikut.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Buka alamat yang ditampilkan Vite, biasanya http://localhost:5173/. Vite meneruskan permintaan /api ke http://127.0.0.1:8000. Jika backend mati, permainan tetap menerima pilihan gambar dan perintah dasar. Perintah tambahan dari model membutuhkan /api/model.

Setelah mengubah kode, jalankan dari frontend.

```powershell
npm.cmd test
npm.cmd run build
```

Di Linux dan macOS gunakan npm sebagai pengganti npm.cmd. Build baru otomatis dipakai demo dan FastAPI ketika halaman dimuat ulang. Tutup semua tab lama jika cache sebelumnya masih aktif. Mode offline hanya aktif di build produksi setelah pemuatan pertama berhasil. Suara dapat tetap memerlukan koneksi.

## Struktur dan pengembangan

- frontend berisi tampilan, karakter, animasi sederhana, suara, alur sesi, pencocokan kata dan cache aplikasi web.
- backend menyajikan UI dan model. Detail ada di backend/README.md.
- model-ai berisi contoh sintetis, pelatihan dan model 1-NN. Lihat model-ai/README.md untuk batas evaluasi.
- frontend/src/main.jsx memasang React. App.jsx mengelola sesi, Settings.jsx mengatur izin, Character.jsx menggambar karakter, lesson.mjs mengatur percakapan, dan useVoice.js mengatur giliran bicara.
- frontend/public menyimpan ikon dan manifest. offline.mjs membuat service worker sesuai nama file build Vite.
- tests berisi uji API, model, sesi simulasi dan browser. Gunakan Node.js 22 dan Python 3.12.
- docs/PENGUJIAN.md memuat skenario pemeriksaan sebelum uji lapangan.

Untuk mengubah materi, edit frontend/src/brain.mjs. Untuk menambah perintah, edit model-ai/data/train.json. Jalankan dari akar proyek:

```sh
python model-ai/train.py
npm --prefix frontend ci
npm --prefix frontend run build
python -m pip install -r requirements-dev.txt
python -m unittest tests.test_api
node --test tests/brain.test.mjs
python -m playwright install chromium
python -m tests.browser
```

Mulai ulang server setelah melatih ulang model. Setiap kategori perlu sedikitnya lima kata.

### Membuat ulang klip setelah mengubah naskah

Build biasa memakai `frontend/src/indonesia.bin` dan indeks `indonesia.json` yang sudah disertakan. Skrip `frontend/scripts/phrases.mjs` mengumpulkan kalimat dari materi latihan. Tambahkan cabang percakapan baru ke skrip itu jika perlu. Tes frontend memeriksa ketersediaan setiap kalimat dalam paket.

Untuk membuat ulang klip, unduh model [Piper id_ID-news_tts-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/id/id_ID/news_tts/medium) beserta berkas `.onnx.json` ke folder yang sama. Gunakan lingkungan Python terpisah dan jalankan dari akar proyek.

```sh
python -m pip install piper-tts==1.9.2 lameenc==1.9.0
python frontend/scripts/render_voice.py path/to/id_ID-news_tts-medium.onnx
npm --prefix frontend test
npm --prefix frontend run build
```

Klip sintetis dibuat dari naskah Lumi AI. [Kartu model Piper](https://huggingface.co/rhasspy/piper-voices/blob/main/id/id_ID/news_tts/medium/MODEL_CARD) merujuk pada [data pelatihan INDspeech_NEWS_TTS](https://github.com/s-sakti/data_indsp_news_tts) berlisensi CC BY-NC-SA 4.0. Periksa ketentuan sumber sebelum penggunaan komersial. Kredit suara dan font ada di frontend/THIRD-PARTY-LICENSES.txt.

## Privasi dan batas penggunaan

Lumi mengenali perintah, memeriksa kosakata, dan memilih kalimat yang ditulis sebelumnya. Tidak ada percakapan generatif bebas atau penilaian pelafalan. Kata yang belum dicocokkan diprioritaskan. Jawaban dengan sentuhan ikut terhitung. Progres mengukur aktivitas dalam permainan saja.

React menggunakan localStorage untuk daftar kata yang cocok serta preferensi gaya dan suara. Pendamping bisa menghapus progres lokal. Persetujuan sesi tidak memverifikasi usia. Kamera depan mati secara bawaan. Jika diaktifkan pendamping, video hanya ditampilkan sebagai pratinjau lokal. Saat aplikasi disembunyikan, audio dan kamera dihentikan. Ketuk **Lanjut belajar** setelah kembali. Izin aplikasi untuk mikrofon dan kamera direset saat selesai atau keluar.

Aplikasi tidak menyimpan audio atau transkrip. Penyedia layanan suara browser atau sistem operasi dapat memproses audio melalui internet. Hindari informasi pribadi. Gunakan pilihan gambar bila pemrosesan suara tidak diinginkan. Sebelum penggunaan bersama anak, tinjau penyedia suara, persetujuan orang tua, keamanan dan isi materi. Gunakan dengan pendamping. Lumi tidak mendiagnosis gangguan bicara.
